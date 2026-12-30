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
	"harns-platform/pkg/twin/i18n"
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
	Type       string              `json:"type"`
	RequestID  string              `json:"requestId"`
	Actions    []ControlActionItem `json:"actions"`
	SessionID  string              `json:"sessionId,omitempty"`
	DeviceKeys []string            `json:"deviceKeys,omitempty"`
	Data       json.RawMessage     `json:"data,omitempty"`
}

var streamUpgrader = websocket.Upgrader{
	ReadBufferSize:  4096,
	WriteBufferSize: 4096,
	CheckOrigin:     func(*http.Request) bool { return true },
}

func isStreamingDatasetType(dsType string) bool {
	switch dsType {
	case datasource.TypeMQTT, datasource.TypeKafka, datasource.TypeWebSocket, datasource.TypeHarnsGateway, datasource.TypeHarnsIoT:
		return true
	default:
		return false
	}
}

func extractStreamErrorMessage(lang string, err error) string {
	if err == nil {
		return ""
	}
	var apiErr *response.APIError
	if errors.As(err, &apiErr) {
		if apiErr.MsgID != "" {
			return i18n.Translate(lang, apiErr.MsgID, apiErr.Args...)
		}
		return apiErr.Message
	}
	return err.Error()
}

// StreamGuardOptions hooks optional runtime authorization policies into a dataset WebSocket stream.
type StreamGuardOptions struct {
	// CheckControl is evaluated on every inbound "control" or "message" frame.
	// If it returns a non-nil error, the downstream action is blocked.
	CheckControl func(actions []ControlActionItem, isRawMessage bool) error
	// CheckSession is evaluated before downstream writes/controls and periodically;
	// returning an error immediately terminates the WebSocket session (e.g. policyVersion revoked).
	CheckSession func() error
	// OnControlResult receives every control attempt outcome (including denied attempts).
	OnControlResult func(actions []ControlActionItem, sessionID string, accepted int, err error)
}

// StreamHandler handles GET /api/v1/datasets/:id/stream and provides a full-duplex WebSocket
// for live upstream dataset pushes ("data") and downstream reverse-control commands ("control" -> "control_ack").
func (s *Service) StreamHandler(c *gin.Context) {
	s.ServeStreamWithGuard(c, c.Param("id"), StreamGuardOptions{})
}

// ServeStreamWithGuard runs the dataset WebSocket stream for datasetID under optional runtime security guards.
func (s *Service) ServeStreamWithGuard(c *gin.Context, rawID string, guard StreamGuardOptions) {
	if err := s.checkDataQueryGuard(); err != nil {
		response.WriteError(c, err)
		return
	}
	id := strings.TrimSpace(rawID)
	if id == "" {
		response.WriteError(c, response.ErrBadRequestI18n("dataset.id_required"))
		return
	}
	operator := operatorFromContext(c)
	d, err := s.GetByID(c.Request.Context(), id)
	if err != nil {
		response.WriteError(c, err)
		return
	}
	if d.Status != StatusEnabled {
		response.WriteError(c, response.ErrBadRequestI18n("dataset.disabled"))
		return
	}
	lang := i18n.Lang(c)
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

	var iotDeviceUpdaterMu sync.Mutex
	var iotDeviceUpdater func(keys []string)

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
			case "subscribe_devices":
				iotDeviceUpdaterMu.Lock()
				updater := iotDeviceUpdater
				iotDeviceUpdaterMu.Unlock()
				if updater != nil {
					updater(inbound.DeviceKeys)
				}
			case "control":
				reqID := strings.TrimSpace(inbound.RequestID)
				actions := inbound.Actions
				sessionID := strings.TrimSpace(inbound.SessionID)
				go func() {
					if guard.CheckSession != nil {
						if sessErr := guard.CheckSession(); sessErr != nil {
							if guard.OnControlResult != nil {
								guard.OnControlResult(actions, sessionID, 0, sessErr)
							}
							okVal := false
							writeFrame(datasetStreamMessage{
								Type:      "control_ack",
								RequestID: reqID,
								OK:        &okVal,
								Message:   extractStreamErrorMessage(lang, sessErr),
							})
							cancel()
							return
						}
					}
					if guard.CheckControl != nil {
						if guardErr := guard.CheckControl(actions, false); guardErr != nil {
							if guard.OnControlResult != nil {
								guard.OnControlResult(actions, sessionID, 0, guardErr)
							}
							okVal := false
							writeFrame(datasetStreamMessage{
								Type:      "control_ack",
								RequestID: reqID,
								OK:        &okVal,
								Message:   extractStreamErrorMessage(lang, guardErr),
							})
							return
						}
					}
					ctrlCtx, ctrlCancel := context.WithTimeout(ctx, 15*time.Second)
					defer ctrlCancel()
					res, ctrlErr := s.ControlByID(ctrlCtx, d.ID, ControlRequest{Actions: actions, SessionID: sessionID}, operator)
					if guard.OnControlResult != nil {
						accepted := 0
						if res != nil {
							accepted = res.Accepted
						}
						guard.OnControlResult(actions, sessionID, accepted, ctrlErr)
					}
					if ctrlErr != nil {
						okVal := false
						writeFrame(datasetStreamMessage{
							Type:      "control_ack",
							RequestID: reqID,
							OK:        &okVal,
							Message:   extractStreamErrorMessage(lang, ctrlErr),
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
			case "message":
				payload := append([]byte(nil), bytes.TrimSpace(inbound.Data)...)
				go func() {
					if guard.CheckSession != nil {
						if sessErr := guard.CheckSession(); sessErr != nil {
							write("error", nil, extractStreamErrorMessage(lang, sessErr))
							cancel()
							return
						}
					}
					if guard.CheckControl != nil {
						if guardErr := guard.CheckControl(nil, true); guardErr != nil {
							write("error", nil, extractStreamErrorMessage(lang, guardErr))
							return
						}
					}
					if msgErr := s.forwardStreamMessage(ctx, d, ds, payload); msgErr != nil {
						write("error", nil, extractStreamErrorMessage(lang, msgErr))
					}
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
		snapshotKey := kafkaSnapshotKey(ds.ID, strings.TrimSpace(q.Topic), q.ResponsePath, q.TransformScript)
		writeKafkaPayload := func(raw []byte) {
			data, decodeErr := decodeDatasetStreamPayload(d, raw)
			if decodeErr != nil {
				write("error", nil, decodeErr.Error())
				return
			}
			kafkaSnapshotCache.Merge(snapshotKey, data)
			merged, _ := kafkaSnapshotCache.Get(snapshotKey)
			write("data", merged, "")
		}
		if latest := sub.Latest(); latest != nil {
			writeKafkaPayload(latest.Payload)
		}
		for {
			select {
			case msg, ok := <-sub.C:
				if !ok {
					return
				}
				writeKafkaPayload(msg.Payload)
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
		ch, release := subscribeUpstreamWebSocket(d.ID, ds, dsCfg, q)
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
	case datasource.TypeHarnsIoT:
		var dsCfg datasource.HarnsIoTConfig
		if err := json.Unmarshal(ds.Config, &dsCfg); err != nil {
			write("error", nil, "解析 Harns IoT 数据源配置失败")
			return
		}
		var q HarnsIotConfig
		if err := json.Unmarshal(d.QueryConfig, &q); err != nil {
			write("error", nil, "解析 Harns IoT 数据集配置失败")
			return
		}
		if strings.TrimSpace(q.ThingModelID) == "" {
			data, _, sampleErr := execSamplePayload(d.QueryConfig, "", datasource.TypeHarnsIoT)
			if sampleErr != nil {
				write("error", nil, sampleErr.Error())
			} else {
				write("data", data, "")
			}
			<-ctx.Done()
			return
		}
		initialKeys := parseDeviceKeyCSV(c.Query("deviceKeys"))
		ch, errCh, updateDevices, release := subscribeHarnsIoTStream(d, ds, dsCfg, q, initialKeys)
		defer release()
		iotDeviceUpdaterMu.Lock()
		iotDeviceUpdater = updateDevices
		iotDeviceUpdaterMu.Unlock()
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
		return decodeStreamPayload(raw, q.ResponsePath, q.TransformScript, fallback)
	case datasource.TypeKafka:
		var q KafkaQueryConfig
		_ = json.Unmarshal(d.QueryConfig, &q)
		return decodeStreamPayload(raw, q.ResponsePath, q.TransformScript, fallback)
	case datasource.TypeWebSocket:
		var q WebSocketQueryConfig
		_ = json.Unmarshal(d.QueryConfig, &q)
		return decodeStreamPayload(raw, q.ResponsePath, q.TransformScript, fallback)
	default:
		return fallback, nil
	}
}

func (s *Service) forwardStreamMessage(
	ctx context.Context,
	d *Dataset,
	ds *datasource.Datasource,
	payload []byte,
) error {
	if len(payload) == 0 || bytes.Equal(payload, []byte("null")) {
		return response.ErrBadRequestI18n("dataset.connection_message_empty")
	}
	switch d.Type {
	case datasource.TypeWebSocket:
		return sendUpstreamWebSocketMessage(d.ID, payload)
	case datasource.TypeMQTT:
		var q MQTTQueryConfig
		if err := json.Unmarshal(d.QueryConfig, &q); err != nil {
			return response.ErrBadRequestI18n("dataset.mqtt_query_config_invalid", err.Error())
		}
		topic := strings.TrimSpace(q.Topic)
		if topic == "" {
			return response.ErrBadRequestI18n("dataset.mqtt_topic_required")
		}
		client, err := datasource.AcquireMQTTClient(ds)
		if err != nil {
			return response.ErrInternalI18n("datasource.mqtt_publish_failed", topic, err.Error())
		}
		return client.Publish(ctx, topic, payload, q.QoS)
	default:
		return response.ErrBadRequestI18n("dataset.connection_message_unsupported", d.Type)
	}
}

func sendUpstreamWebSocketMessage(datasetID string, payload []byte) error {
	upstreamWSHub.mu.Lock()
	var conn *websocket.Conn
	for _, entry := range upstreamWSHub.streams {
		if entry.datasetID == datasetID && entry.conn != nil {
			conn = entry.conn
			break
		}
	}
	upstreamWSHub.mu.Unlock()
	if conn == nil {
		return response.ErrBadRequestI18n("dataset.websocket_not_connected")
	}
	if err := conn.WriteMessage(websocket.TextMessage, payload); err != nil {
		return response.ErrInternalI18n("dataset.websocket_send_failed", err.Error())
	}
	return nil
}

type upstreamWSStream struct {
	datasetID string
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
	datasetID string,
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
			datasetID: datasetID,
			cancel:    cancel,
			listeners: map[uint64]chan []byte{},
		}
		upstreamWSHub.streams[key] = entry
		go runUpstreamWebSocket(ctx, key, entry, cfg, q)
	} else if entry.datasetID == "" {
		entry.datasetID = datasetID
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
		if strings.HasPrefix(strings.ToLower(strings.TrimSpace(cfg.URL)), "wss://") {
			tlsCfg, tlsErr := datasource.BuildTLSConfig(cfg.EffectiveTLSClientConfig())
			if tlsErr != nil {
				return
			}
			dialer.TLSClientConfig = tlsCfg
		}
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

type harnsIoTStreamListener struct {
	dataCh     chan map[string]any
	errCh      chan string
	deviceKeys []string
}

type harnsIoTStreamEntry struct {
	datasetID string
	cancel    context.CancelFunc
	listeners map[uint64]*harnsIoTStreamListener
	nextID    uint64
	latest    map[string]any
	latestRaw []byte
	pollNow   chan struct{}
}

var harnsIoTStreamHub = struct {
	mu      sync.Mutex
	streams map[string]*harnsIoTStreamEntry
}{streams: map[string]*harnsIoTStreamEntry{}}

func sanitizeIoTStreamDeviceKeys(keys []string) []string {
	if len(keys) == 0 {
		return nil
	}
	return parseDeviceKeyCSV(strings.Join(keys, ","))
}

func subscribeHarnsIoTStream(
	d *Dataset,
	ds *datasource.Datasource,
	cfg datasource.HarnsIoTConfig,
	q HarnsIotConfig,
	initialDeviceKeys []string,
) (<-chan map[string]any, <-chan string, func([]string), func()) {
	intervalMs := d.RefreshIntervalMs
	if intervalMs <= 0 {
		intervalMs = 2000
	}
	if intervalMs < 200 {
		intervalMs = 200
	}
	tmID := strings.TrimSpace(q.ThingModelID)
	key := fmt.Sprintf("%s|%s|%s|%d|%s", d.ID, ds.ID, tmID, intervalMs, string(ds.Config))

	harnsIoTStreamHub.mu.Lock()
	isNew := false
	entry := harnsIoTStreamHub.streams[key]
	if entry == nil {
		isNew = true
		ctx, cancel := context.WithCancel(context.Background())
		entry = &harnsIoTStreamEntry{
			datasetID: d.ID,
			cancel:    cancel,
			listeners: make(map[uint64]*harnsIoTStreamListener),
			pollNow:   make(chan struct{}, 1),
		}
		harnsIoTStreamHub.streams[key] = entry
		go runHarnsIoTPoller(ctx, key, entry, cfg, q, time.Duration(intervalMs)*time.Millisecond)
	}
	entry.nextID++
	subID := entry.nextID
	listener := &harnsIoTStreamListener{
		dataCh:     make(chan map[string]any, 16),
		errCh:      make(chan string, 4),
		deviceKeys: sanitizeIoTStreamDeviceKeys(initialDeviceKeys),
	}
	entry.listeners[subID] = listener
	latest := cloneGatewayRow(entry.latest)
	harnsIoTStreamHub.mu.Unlock()

	if latest != nil {
		listener.dataCh <- latest
	}
	if !isNew && len(listener.deviceKeys) > 0 {
		select {
		case entry.pollNow <- struct{}{}:
		default:
		}
	}

	updateDevices := func(nextKeys []string) {
		cleaned := sanitizeIoTStreamDeviceKeys(nextKeys)
		harnsIoTStreamHub.mu.Lock()
		cur, ok := harnsIoTStreamHub.streams[key]
		if ok && cur == entry {
			if l, exists := cur.listeners[subID]; exists {
				l.deviceKeys = cleaned
			}
		}
		harnsIoTStreamHub.mu.Unlock()
		select {
		case entry.pollNow <- struct{}{}:
		default:
		}
	}

	var once sync.Once
	release := func() {
		once.Do(func() {
			harnsIoTStreamHub.mu.Lock()
			if cur, ok := harnsIoTStreamHub.streams[key]; ok && cur == entry {
				delete(cur.listeners, subID)
				if len(cur.listeners) == 0 {
					delete(harnsIoTStreamHub.streams, key)
					cur.cancel()
				}
			}
			harnsIoTStreamHub.mu.Unlock()
		})
	}
	return listener.dataCh, listener.errCh, updateDevices, release
}

func collectActiveIoTDeviceKeys(key string, entry *harnsIoTStreamEntry) (wantAll bool, keys []string) {
	harnsIoTStreamHub.mu.Lock()
	defer harnsIoTStreamHub.mu.Unlock()
	if harnsIoTStreamHub.streams[key] != entry {
		return false, nil
	}
	seen := make(map[string]struct{})
	for _, l := range entry.listeners {
		for _, dk := range l.deviceKeys {
			if dk == harnsIoTAllDevicesKey {
				wantAll = true
				continue
			}
			if _, dup := seen[dk]; !dup {
				seen[dk] = struct{}{}
				keys = append(keys, dk)
			}
		}
	}
	return wantAll, keys
}

func runHarnsIoTPoller(
	ctx context.Context,
	key string,
	entry *harnsIoTStreamEntry,
	cfg datasource.HarnsIoTConfig,
	q HarnsIotConfig,
	interval time.Duration,
) {
	tmID := strings.TrimSpace(q.ThingModelID)
	deviceCache := make(map[string]IoTDeviceItem)
	var cachedList []IoTDeviceItem
	var lastDeviceRefresh time.Time

	refreshDevices := func(pollCtx context.Context, force bool) error {
		if !force && len(cachedList) > 0 && time.Since(lastDeviceRefresh) < 15*time.Second {
			return nil
		}
		items, err := fetchHarnsIoTDevices(pollCtx, cfg, tmID, "")
		if err != nil {
			return err
		}
		cachedList = items
		deviceCache = make(map[string]IoTDeviceItem, len(items))
		for _, it := range items {
			if strings.TrimSpace(it.DeviceKey) != "" {
				deviceCache[it.DeviceKey] = it
			}
		}
		lastDeviceRefresh = time.Now()
		return nil
	}

	pollOnce := func(forceBroadcast bool) {
		pollCtx, cancel := context.WithTimeout(ctx, 12*time.Second)
		defer cancel()

		wantAll, requestedKeys := collectActiveIoTDeviceKeys(key, entry)
		needRefresh := wantAll || len(cachedList) == 0
		if !needRefresh {
			for _, dk := range requestedKeys {
				if _, ok := deviceCache[dk]; !ok {
					needRefresh = true
					break
				}
			}
		}
		if err := refreshDevices(pollCtx, needRefresh); err != nil {
			broadcastHarnsIoTError(key, entry, err.Error())
			return
		}

		var targets []IoTDeviceItem
		if wantAll {
			targets = cachedList
		} else if len(requestedKeys) > 0 {
			for _, dk := range requestedKeys {
				if dev, ok := deviceCache[dk]; ok {
					targets = append(targets, dev)
				}
			}
		}
		if len(targets) == 0 && len(cachedList) > 0 {
			if def := selectTargetIoTDevice(cachedList, strings.TrimSpace(q.TestDeviceKey), ""); def != nil {
				targets = []IoTDeviceItem{*def}
			}
		}

		snapshots := fetchHarnsIoTAllDeviceSnapshots(pollCtx, cfg, targets)
		devicesMap := make(map[string]any, len(snapshots))
		for _, snap := range snapshots {
			if dk, ok := snap["deviceKey"].(string); ok && dk != "" {
				devicesMap[dk] = snap
			}
		}
		payload := make(map[string]any, 4)
		if len(snapshots) > 0 {
			for k, v := range snapshots[0] {
				payload[k] = v
			}
		}
		payload["_devices"] = devicesMap
		payload["_list"] = snapshots

		encoded, _ := json.Marshal(payload)

		harnsIoTStreamHub.mu.Lock()
		if harnsIoTStreamHub.streams[key] != entry {
			harnsIoTStreamHub.mu.Unlock()
			return
		}
		unchanged := !forceBroadcast && entry.latestRaw != nil && bytes.Equal(entry.latestRaw, encoded)
		entry.latest = cloneGatewayRow(payload)
		entry.latestRaw = encoded
		if unchanged {
			harnsIoTStreamHub.mu.Unlock()
			return
		}
		for _, l := range entry.listeners {
			snapshot := cloneGatewayRow(payload)
			select {
			case l.dataCh <- snapshot:
			default:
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
		harnsIoTStreamHub.mu.Unlock()
	}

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

func broadcastHarnsIoTError(key string, entry *harnsIoTStreamEntry, msg string) {
	harnsIoTStreamHub.mu.Lock()
	defer harnsIoTStreamHub.mu.Unlock()
	if harnsIoTStreamHub.streams[key] != entry {
		return
	}
	for _, l := range entry.listeners {
		select {
		case l.errCh <- msg:
		default:
		}
	}
}
