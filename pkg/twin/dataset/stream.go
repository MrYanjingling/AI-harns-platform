package dataset

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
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
	RequestID  string `json:"requestId,omitempty"`
	OK         *bool  `json:"ok,omitempty"`
	Accepted   int    `json:"accepted,omitempty"`
	Data       any    `json:"data,omitempty"`
	Message    string `json:"message,omitempty"`
	ReceivedAt string `json:"receivedAt,omitempty"`
}

type datasetStreamInbound struct {
	Type      string              `json:"type"`
	RequestID string              `json:"requestId"`
	Actions   []ControlActionItem `json:"actions"`
}

var streamUpgrader = websocket.Upgrader{
	ReadBufferSize:  4096,
	WriteBufferSize: 4096,
	CheckOrigin:     func(*http.Request) bool { return true },
}

func isStreamingDatasetType(dsType string) bool {
	switch dsType {
	case datasource.TypeMQTT, datasource.TypeKafka, datasource.TypeWebSocket, datasource.TypeHarnsGateway:
		return true
	default:
		return false
	}
}

func extractStreamErrorMessage(err error) string {
	if err == nil {
		return ""
	}
	var apiErr *response.APIError
	if errors.As(err, &apiErr) {
		return apiErr.Error()
	}
	return err.Error()
}

// StreamHandler handles GET /api/v1/datasets/:id/stream and provides a full-duplex WebSocket
// for live upstream dataset pushes ("data") and downstream reverse-control commands ("control" -> "control_ack").
func (s *Service) StreamHandler(c *gin.Context) {
	id := strings.TrimSpace(c.Param("id"))
	if id == "" {
		response.WriteError(c, response.ErrBadRequest("数据集 ID 不能为空"))
		return
	}
	operator := operatorFromContext(c)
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

	var writeMu sync.Mutex
	writeFrame := func(payload datasetStreamMessage) {
		if payload.DatasetID == "" {
			payload.DatasetID = d.ID
		}
		if payload.ReceivedAt == "" {
			payload.ReceivedAt = time.Now().UTC().Format(time.RFC3339Nano)
		}
		writeMu.Lock()
		defer writeMu.Unlock()
		_ = conn.WriteJSON(payload)
	}

	write := func(typ string, data any, msg string) {
		writeFrame(datasetStreamMessage{
			Type:    typ,
			Data:    data,
			Message: msg,
		})
	}
	writePayload := func(raw []byte) {
		data, decodeErr := decodeDatasetStreamPayload(d, raw)
		if decodeErr != nil {
			write("error", nil, decodeErr.Error())
			return
		}
		write("data", data, "")
	}

	ctx, cancel := context.WithCancel(c.Request.Context())
	defer cancel()
	go func() {
		for {
			_, rawMsg, readErr := conn.ReadMessage()
			if readErr != nil {
				cancel()
				return
			}
			trimmed := bytes.TrimSpace(rawMsg)
			if len(trimmed) == 0 {
				continue
			}
			var inbound datasetStreamInbound
			if jsonErr := json.Unmarshal(trimmed, &inbound); jsonErr != nil {
				continue
			}
			switch strings.ToLower(strings.TrimSpace(inbound.Type)) {
			case "ping":
				writeFrame(datasetStreamMessage{
					Type:      "pong",
					RequestID: inbound.RequestID,
				})
			case "control":
				reqID := strings.TrimSpace(inbound.RequestID)
				actions := inbound.Actions
				go func() {
					ctrlCtx, ctrlCancel := context.WithTimeout(ctx, 15*time.Second)
					defer ctrlCancel()
					res, ctrlErr := s.ControlByID(ctrlCtx, d.ID, ControlRequest{Actions: actions}, operator)
					if ctrlErr != nil {
						okVal := false
						writeFrame(datasetStreamMessage{
							Type:      "control_ack",
							RequestID: reqID,
							OK:        &okVal,
							Message:   extractStreamErrorMessage(ctrlErr),
						})
						return
					}
					okVal := true
					accepted := 0
					if res != nil {
						accepted = res.Accepted
					}
					writeFrame(datasetStreamMessage{
						Type:      "control_ack",
						RequestID: reqID,
						OK:        &okVal,
						Accepted:  accepted,
					})
				}()
			}
		}
	}()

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
	case datasource.TypeHarnsGateway:
		var dsCfg datasource.HarnsGatewayConfig
		if err := json.Unmarshal(ds.Config, &dsCfg); err != nil {
			write("error", nil, "解析 Harns Gateway 数据源配置失败")
			return
		}
		var q HarnsGatewayConfig
		if err := json.Unmarshal(d.QueryConfig, &q); err != nil {
			write("error", nil, "解析 Harns Gateway 数据集配置失败")
			return
		}
		if strings.TrimSpace(q.CollectionID) == "" {
			data, _, sampleErr := execSamplePayload(d.QueryConfig, "", datasource.TypeHarnsGateway)
			if sampleErr != nil {
				write("error", nil, sampleErr.Error())
			} else {
				write("data", data, "")
			}
			<-ctx.Done()
			return
		}
		ch, errCh, release := subscribeHarnsGatewayStream(d, ds, dsCfg, q)
		defer release()
		for {
			select {
			case row, ok := <-ch:
				if !ok {
					return
				}
				write("data", row, "")
			case errMsg, ok := <-errCh:
				if !ok {
					return
				}
				write("error", nil, errMsg)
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

type harnsGatewayStreamListener struct {
	dataCh chan map[string]any
	errCh  chan string
}

type harnsGatewayStreamEntry struct {
	datasetID string
	cancel    context.CancelFunc
	listeners map[uint64]harnsGatewayStreamListener
	nextID    uint64
	latest    map[string]any
	latestRaw []byte
	pollNow   chan struct{}
}

var harnsGatewayStreamHub = struct {
	mu      sync.Mutex
	streams map[string]*harnsGatewayStreamEntry
}{streams: map[string]*harnsGatewayStreamEntry{}}

func cloneGatewayRow(src map[string]any) map[string]any {
	if src == nil {
		return nil
	}
	out := make(map[string]any, len(src))
	for k, v := range src {
		out[k] = v
	}
	return out
}

// triggerHarnsGatewayStreamPoll wakes any active stream poller for datasetID
// so all connected WebSocket clients immediately receive the updated gateway values.
func triggerHarnsGatewayStreamPoll(datasetID string) {
	datasetID = strings.TrimSpace(datasetID)
	if datasetID == "" {
		return
	}
	harnsGatewayStreamHub.mu.Lock()
	var targets []*harnsGatewayStreamEntry
	for _, entry := range harnsGatewayStreamHub.streams {
		if entry.datasetID == datasetID {
			targets = append(targets, entry)
		}
	}
	harnsGatewayStreamHub.mu.Unlock()

	for _, entry := range targets {
		select {
		case entry.pollNow <- struct{}{}:
		default:
		}
	}
}

func subscribeHarnsGatewayStream(
	d *Dataset,
	ds *datasource.Datasource,
	cfg datasource.HarnsGatewayConfig,
	q HarnsGatewayConfig,
) (<-chan map[string]any, <-chan string, func()) {
	intervalMs := d.RefreshIntervalMs
	if intervalMs <= 0 {
		intervalMs = 1000
	}
	if intervalMs < 100 {
		intervalMs = 100
	}
	key := fmt.Sprintf("%s|%s|%s|%d|%s", d.ID, ds.ID, strings.TrimSpace(q.CollectionID), intervalMs, string(ds.Config))

	harnsGatewayStreamHub.mu.Lock()
	entry := harnsGatewayStreamHub.streams[key]
	if entry == nil {
		ctx, cancel := context.WithCancel(context.Background())
		entry = &harnsGatewayStreamEntry{
			datasetID: d.ID,
			cancel:    cancel,
			listeners: make(map[uint64]harnsGatewayStreamListener),
			pollNow:   make(chan struct{}, 1),
		}
		harnsGatewayStreamHub.streams[key] = entry
		go runHarnsGatewayPoller(ctx, key, entry, cfg, strings.TrimSpace(q.CollectionID), time.Duration(intervalMs)*time.Millisecond)
	}
	entry.nextID++
	subID := entry.nextID
	listener := harnsGatewayStreamListener{
		dataCh: make(chan map[string]any, 16),
		errCh:  make(chan string, 4),
	}
	entry.listeners[subID] = listener
	latest := cloneGatewayRow(entry.latest)
	harnsGatewayStreamHub.mu.Unlock()

	if latest != nil {
		listener.dataCh <- latest
	}

	var once sync.Once
	release := func() {
		once.Do(func() {
			harnsGatewayStreamHub.mu.Lock()
			if cur, ok := harnsGatewayStreamHub.streams[key]; ok && cur == entry {
				delete(cur.listeners, subID)
				if len(cur.listeners) == 0 {
					delete(harnsGatewayStreamHub.streams, key)
					cur.cancel()
				}
			}
			harnsGatewayStreamHub.mu.Unlock()
		})
	}
	return listener.dataCh, listener.errCh, release
}

func runHarnsGatewayPoller(
	ctx context.Context,
	key string,
	entry *harnsGatewayStreamEntry,
	cfg datasource.HarnsGatewayConfig,
	collectionID string,
	interval time.Duration,
) {
	pollOnce := func(forceBroadcast bool) {
		pollCtx, cancel := context.WithTimeout(ctx, 10*time.Second)
		defer cancel()

		token, err := harnsGatewayToken(pollCtx, cfg)
		if err != nil {
			broadcastHarnsGatewayError(key, entry, err.Error())
			return
		}
		vars, err := fetchGatewayCollectionVariables(pollCtx, cfg, collectionID, token)
		if err != nil {
			broadcastHarnsGatewayError(key, entry, fmt.Sprintf("查询采集通道点位数据失败: %v", err))
			return
		}
		row := make(map[string]any, len(vars))
		for _, v := range vars {
			name := strings.TrimSpace(v.Name)
			if name != "" {
				row[name] = v.Value
			}
		}
		encoded, _ := json.Marshal(row)

		harnsGatewayStreamHub.mu.Lock()
		if harnsGatewayStreamHub.streams[key] != entry {
			harnsGatewayStreamHub.mu.Unlock()
			return
		}
		unchanged := !forceBroadcast && entry.latestRaw != nil && bytes.Equal(entry.latestRaw, encoded)
		entry.latest = cloneGatewayRow(row)
		entry.latestRaw = encoded
		if unchanged {
			harnsGatewayStreamHub.mu.Unlock()
			return
		}
		for _, l := range entry.listeners {
			snapshot := cloneGatewayRow(row)
			select {
			case l.dataCh <- snapshot:
			default:
				// Replace oldest unread snapshot with latest so slow clients stay fresh.
				select {
				case <-l.dataCh:
				default:
				}
				select {
				case l.dataCh <- snapshot:
				default:
				}
			}
		}
		harnsGatewayStreamHub.mu.Unlock()
	}

	// Initial immediate fetch for first paint.
	pollOnce(true)

	ticker := time.NewTicker(interval)
	defer ticker.Stop()

	for {
		select {
		case <-ctx.Done():
			return
		case <-entry.pollNow:
			pollOnce(true)
		case <-ticker.C:
			pollOnce(false)
		}
	}
}

func broadcastHarnsGatewayError(key string, entry *harnsGatewayStreamEntry, msg string) {
	harnsGatewayStreamHub.mu.Lock()
	defer harnsGatewayStreamHub.mu.Unlock()
	if harnsGatewayStreamHub.streams[key] != entry {
		return
	}
	for _, l := range entry.listeners {
		select {
		case l.errCh <- msg:
		default:
		}
	}
}
