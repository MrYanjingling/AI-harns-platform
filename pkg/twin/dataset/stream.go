package dataset

import (
	"context"
	"encoding/json"
	"net/http"
	"strings"
	"sync"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/gorilla/websocket"

	"harns-platform/pkg/twin/apis/response"
	"harns-platform/pkg/twin/datasource"
)

type datasetStreamMessage struct {
	Type       string `json:"type"`
	DatasetID  string `json:"datasetId,omitempty"`
	Data       any    `json:"data,omitempty"`
	Message    string `json:"message,omitempty"`
	ReceivedAt string `json:"receivedAt,omitempty"`
}

var streamUpgrader = websocket.Upgrader{
	ReadBufferSize:  4096,
	WriteBufferSize: 4096,
	CheckOrigin:     func(*http.Request) bool { return true },
}

func isStreamingDatasetType(dsType string) bool {
	switch dsType {
	case datasource.TypeMQTT, datasource.TypeKafka, datasource.TypeWebSocket:
		return true
	default:
		return false
	}
}

// StreamHandler handles GET /api/v1/datasets/:id/stream and pushes live dataset messages via WebSocket.
func (s *Service) StreamHandler(c *gin.Context) {
	id := strings.TrimSpace(c.Param("id"))
	if id == "" {
		response.WriteError(c, response.ErrBadRequest("数据集 ID 不能为空"))
		return
	}
	d, err := s.GetByID(c.Request.Context(), id)
	if err != nil {
		response.WriteError(c, err)
		return
	}
	if d.Status != StatusEnabled {
		response.WriteError(c, response.ErrBadRequest("数据集已禁用"))
		return
	}
	if !isStreamingDatasetType(d.Type) {
		response.WriteError(c, response.ErrBadRequest("该数据集类型不支持流式订阅"))
		return
	}
	ds, err := s.dsSvc.GetByID(c.Request.Context(), d.DatasourceID)
	if err != nil {
		response.WriteError(c, err)
		return
	}

	conn, err := streamUpgrader.Upgrade(c.Writer, c.Request, nil)
	if err != nil {
		return
	}
	defer func() { _ = conn.Close() }()

	ctx, cancel := context.WithCancel(c.Request.Context())
	defer cancel()
	go func() {
		for {
			if _, _, readErr := conn.ReadMessage(); readErr != nil {
				cancel()
				return
			}
		}
	}()

	write := func(typ string, data any, msg string) {
		payload := datasetStreamMessage{
			Type:       typ,
			DatasetID:  d.ID,
			Data:       data,
			Message:    msg,
			ReceivedAt: time.Now().UTC().Format(time.RFC3339Nano),
		}
		_ = conn.WriteJSON(payload)
	}
	writePayload := func(raw []byte) {
		data, decodeErr := decodeDatasetStreamPayload(d, raw)
		if decodeErr != nil {
			write("error", nil, decodeErr.Error())
			return
		}
		write("data", data, "")
	}

	switch d.Type {
	case datasource.TypeMQTT:
		var q MQTTQueryConfig
		if err := json.Unmarshal(d.QueryConfig, &q); err != nil {
			write("error", nil, "解析 MQTT 数据集配置失败")
			return
		}
		mux, err := datasource.AcquireMQTTClient(ds)
		if err != nil {
			write("error", nil, err.Error())
			return
		}
		sub, err := mux.Subscribe(ctx, strings.TrimSpace(q.Topic), q.QoS)
		if err != nil {
			write("error", nil, err.Error())
			return
		}
		defer sub.Close()
		if latest := sub.Latest(); latest != nil {
			writePayload(latest.Payload)
		}
		for {
			select {
			case msg, ok := <-sub.C:
				if !ok {
					return
				}
				writePayload(msg.Payload)
			case <-ctx.Done():
				return
			}
		}
	case datasource.TypeKafka:
		var q KafkaQueryConfig
		if err := json.Unmarshal(d.QueryConfig, &q); err != nil {
			write("error", nil, "解析 Kafka 数据集配置失败")
			return
		}
		mux, err := datasource.AcquireKafkaClient(ds)
		if err != nil {
			write("error", nil, err.Error())
			return
		}
		sub, err := mux.Subscribe(q.Topic, q.GroupID)
		if err != nil {
			write("error", nil, err.Error())
			return
		}
		defer sub.Close()
		if latest := sub.Latest(); latest != nil {
			writePayload(latest.Payload)
		}
		for {
			select {
			case msg, ok := <-sub.C:
				if !ok {
					return
				}
				writePayload(msg.Payload)
			case <-ctx.Done():
				return
			}
		}
	case datasource.TypeWebSocket:
		var dsCfg datasource.WebSocketConfig
		if err := json.Unmarshal(ds.Config, &dsCfg); err != nil {
			write("error", nil, "解析 WebSocket 数据源配置失败")
			return
		}
		var q WebSocketQueryConfig
		if err := json.Unmarshal(d.QueryConfig, &q); err == nil {
			// query config is optional for websocket datasets
		}
		ch, release := subscribeUpstreamWebSocket(ds, dsCfg, q)
		defer release()
		for {
			select {
			case raw, ok := <-ch:
				if !ok {
					return
				}
				writePayload(raw)
			case <-ctx.Done():
				return
			}
		}
	}
}

func decodeDatasetStreamPayload(d *Dataset, raw []byte) (any, error) {
	fallback := map[string]any{"value": string(raw)}
	switch d.Type {
	case datasource.TypeMQTT:
		var q MQTTQueryConfig
		_ = json.Unmarshal(d.QueryConfig, &q)
		return decodeStreamPayload(raw, q.ResponsePath, fallback)
	case datasource.TypeKafka:
		var q KafkaQueryConfig
		_ = json.Unmarshal(d.QueryConfig, &q)
		return decodeStreamPayload(raw, q.ResponsePath, fallback)
	case datasource.TypeWebSocket:
		var q WebSocketQueryConfig
		_ = json.Unmarshal(d.QueryConfig, &q)
		return decodeStreamPayload(raw, q.ResponsePath, fallback)
	default:
		return fallback, nil
	}
}

type upstreamWSStream struct {
	cancel    context.CancelFunc
	listeners map[uint64]chan []byte
	nextID    uint64
	latest    []byte
	conn      *websocket.Conn
}

var upstreamWSHub = struct {
	mu      sync.Mutex
	streams map[string]*upstreamWSStream
}{streams: map[string]*upstreamWSStream{}}

func subscribeUpstreamWebSocket(
	ds *datasource.Datasource,
	cfg datasource.WebSocketConfig,
	q WebSocketQueryConfig,
) (<-chan []byte, func()) {
	key := ds.ID + "|" + string(ds.Config) + "|" + q.Channel + "|" + q.SubscribeMessage
	upstreamWSHub.mu.Lock()
	entry := upstreamWSHub.streams[key]
	if entry == nil {
		ctx, cancel := context.WithCancel(context.Background())
		entry = &upstreamWSStream{
			cancel:    cancel,
			listeners: map[uint64]chan []byte{},
		}
		upstreamWSHub.streams[key] = entry
		go runUpstreamWebSocket(ctx, key, entry, cfg, q)
	}
	entry.nextID++
	subID := entry.nextID
	ch := make(chan []byte, 32)
	entry.listeners[subID] = ch
	latest := append([]byte(nil), entry.latest...)
	upstreamWSHub.mu.Unlock()

	if latest != nil {
		select {
		case ch <- latest:
		default:
		}
	}

	var once sync.Once
	release := func() {
		once.Do(func() {
			var closeConn *websocket.Conn
			upstreamWSHub.mu.Lock()
			if cur, ok := upstreamWSHub.streams[key]; ok && cur == entry {
				delete(cur.listeners, subID)
				if len(cur.listeners) == 0 {
					delete(upstreamWSHub.streams, key)
					cur.cancel()
					closeConn = cur.conn
					cur.conn = nil
				}
			}
			upstreamWSHub.mu.Unlock()
			if closeConn != nil {
				_ = closeConn.Close()
			}
		})
	}
	return ch, release
}

func runUpstreamWebSocket(
	ctx context.Context,
	key string,
	entry *upstreamWSStream,
	cfg datasource.WebSocketConfig,
	q WebSocketQueryConfig,
) {
	reconnectInterval := time.Duration(cfg.ReconnectIntervalMs) * time.Millisecond
	if reconnectInterval <= 0 {
		reconnectInterval = 5 * time.Second
	}
	for {
		if ctx.Err() != nil {
			return
		}
		headers := http.Header{}
		for k, v := range cfg.Headers {
			if strings.TrimSpace(k) != "" {
				headers.Set(k, v)
			}
		}
		if token := strings.TrimSpace(cfg.Token); token != "" && headers.Get("Authorization") == "" {
			headers.Set("Authorization", "Bearer "+token)
		}
		dialer := websocket.Dialer{HandshakeTimeout: 10 * time.Second}
		conn, resp, err := dialer.DialContext(ctx, cfg.URL, headers)
		if resp != nil && resp.Body != nil {
			_ = resp.Body.Close()
		}
		if err != nil {
			timer := time.NewTimer(reconnectInterval)
			select {
			case <-ctx.Done():
				timer.Stop()
				return
			case <-timer.C:
				continue
			}
		}
		if ctx.Err() != nil {
			_ = conn.Close()
			return
		}
		upstreamWSHub.mu.Lock()
		if upstreamWSHub.streams[key] != entry {
			upstreamWSHub.mu.Unlock()
			_ = conn.Close()
			return
		}
		entry.conn = conn
		upstreamWSHub.mu.Unlock()

		if msg := strings.TrimSpace(q.SubscribeMessage); msg != "" {
			_ = conn.WriteMessage(websocket.TextMessage, []byte(msg))
		}

		for {
			_, data, readErr := conn.ReadMessage()
			if readErr != nil {
				break
			}
			copied := append([]byte(nil), data...)
			upstreamWSHub.mu.Lock()
			entry.latest = copied
			for _, ch := range entry.listeners {
				select {
				case ch <- copied:
				default:
				}
			}
			upstreamWSHub.mu.Unlock()
		}

		upstreamWSHub.mu.Lock()
		if entry.conn == conn {
			entry.conn = nil
		}
		upstreamWSHub.mu.Unlock()
		_ = conn.Close()
		if ctx.Err() != nil {
			return
		}
		timer := time.NewTimer(reconnectInterval)
		select {
		case <-ctx.Done():
			timer.Stop()
			return
		case <-timer.C:
		}
	}
}
