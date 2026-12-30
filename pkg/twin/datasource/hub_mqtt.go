package datasource

import (
	"context"
	"encoding/json"
	"fmt"
	"strings"
	"sync"
	"time"

	mqtt "github.com/eclipse/paho.mqtt.golang"
	"github.com/oklog/ulid/v2"

	"harns-platform/pkg/twin/apis/response"
	"harns-platform/pkg/twin/logging"
)

// Default MQTT multiplexing parameters aligned with CDP MqttClientProperties:
//   - keep-alive-secs: 60
//   - re-interval: 5000ms
//   - re-subscribe-batch-size: 20
const (
	DefaultMQTTKeepAliveSec         = 60
	DefaultMQTTConnectTimeout       = 5 * time.Second
	DefaultMQTTReconnectInterval    = 5 * time.Second
	DefaultMQTTResubscribeBatchSize = 20
	DefaultMQTTSubscriberBuffer     = 32
	DefaultMQTTProbeWait            = 1500 * time.Millisecond
)

// MQTTMessage represents a single payload received from a multiplexed MQTT topic subscription.
type MQTTMessage struct {
	Topic      string
	Payload    []byte
	QoS        byte
	Retained   bool
	ReceivedAt time.Time
}

// MQTTTopicSubscription is a reference-counted stream handle for a single subscriber on a multiplexed MQTT client.
type MQTTTopicSubscription struct {
	C         <-chan MQTTMessage
	latest    *MQTTMessage
	closeOnce sync.Once
	onClose   func()
}

// Latest returns the cached latest message that was already present at subscription time (if any).
func (s *MQTTTopicSubscription) Latest() *MQTTMessage {
	return s.latest
}

// Close detaches this subscriber and unsubscribes from the Broker if no other subscribers or pinned datasets remain.
func (s *MQTTTopicSubscription) Close() {
	s.closeOnce.Do(func() {
		if s.onClose != nil {
			s.onClose()
		}
	})
}

type mqttTopicSlot struct {
	filter           string
	qos              byte
	brokerSubscribed bool
	pinnedDatasets   map[string]byte
	listeners        map[uint64]chan MQTTMessage
	latest           *MQTTMessage
}

func (s *mqttTopicSlot) desiredQoS() byte {
	var maxQ byte
	for _, q := range s.pinnedDatasets {
		if q > maxQ {
			maxQ = q
		}
	}
	if s.qos > maxQ {
		maxQ = s.qos
	}
	return maxQ
}

func (s *mqttTopicSlot) active() bool {
	return len(s.pinnedDatasets) > 0 || len(s.listeners) > 0
}

// MultiplexedMQTTClient maintains a single persistent MQTT connection per Datasource
// and multiplexes multiple dataset topic filters, wildcard matching, reconnect batch re-subscription,
// and latest-message caching over that single connection.
type MultiplexedMQTTClient struct {
	datasourceID string
	fingerprint  string
	cfg          MQTTConfig
	brokerURL    string
	isTLS        bool

	connectMu sync.Mutex

	mu            sync.RWMutex
	client        mqtt.Client
	closed        bool
	nextSubID     uint64
	topics        map[string]*mqttTopicSlot
	datasetTopics map[string]string
}

func newMultiplexedMQTTClient(datasourceID, fingerprint string, cfg MQTTConfig) (*MultiplexedMQTTClient, error) {
	brokerURL, isTLS, err := NormalizeMQTTBrokerURL(cfg.BrokerURL)
	if err != nil {
		return nil, err
	}
	if cfg.KeepAliveSec <= 0 {
		cfg.KeepAliveSec = DefaultMQTTKeepAliveSec
	}
	return &MultiplexedMQTTClient{
		datasourceID:  datasourceID,
		fingerprint:   fingerprint,
		cfg:           cfg,
		brokerURL:     brokerURL,
		isTLS:         isTLS,
		topics:        make(map[string]*mqttTopicSlot),
		datasetTopics: make(map[string]string),
	}, nil
}

func clampMQTTQoS(qos int) byte {
	if qos < 0 {
		return 0
	}
	if qos > 2 {
		return 2
	}
	return byte(qos)
}

func (c *MultiplexedMQTTClient) runtimeClientID() string {
	if id := strings.TrimSpace(c.cfg.ClientID); id != "" {
		return id
	}
	suffix := strings.ToLower(ulid.Make().String())
	if len(suffix) > 10 {
		suffix = suffix[len(suffix)-10:]
	}
	if c.datasourceID != "" && !strings.HasPrefix(c.datasourceID, "anon:") {
		dsPart := c.datasourceID
		if len(dsPart) > 16 {
			dsPart = dsPart[len(dsPart)-16:]
		}
		return "twin-mqtt-" + strings.ToLower(dsPart) + "-" + suffix
	}
	return "twin-mqtt-" + suffix
}

func (c *MultiplexedMQTTClient) ensureConnected(ctx context.Context) (mqtt.Client, error) {
	c.mu.RLock()
	if c.closed {
		c.mu.RUnlock()
		return nil, fmt.Errorf("MQTT 客户端已关闭")
	}
	if c.client != nil && c.client.IsConnectionOpen() {
		cl := c.client
		c.mu.RUnlock()
		return cl, nil
	}
	c.mu.RUnlock()

	c.connectMu.Lock()
	defer c.connectMu.Unlock()

	c.mu.RLock()
	if c.closed {
		c.mu.RUnlock()
		return nil, fmt.Errorf("MQTT 客户端已关闭")
	}
	if c.client != nil && c.client.IsConnectionOpen() {
		cl := c.client
		c.mu.RUnlock()
		return cl, nil
	}
	prevClient := c.client
	c.mu.RUnlock()

	if prevClient != nil {
		prevClient.Disconnect(50)
	}

	timeout := DefaultMQTTConnectTimeout
	if deadline, ok := ctx.Deadline(); ok {
		if rem := time.Until(deadline); rem > 0 && rem < timeout {
			timeout = rem
		}
	}

	opts := mqtt.NewClientOptions()
	opts.AddBroker(c.brokerURL)
	opts.SetClientID(c.runtimeClientID())
	opts.SetUsername(strings.TrimSpace(c.cfg.Username))
	opts.SetPassword(c.cfg.Password)
	opts.SetCleanSession(c.cfg.CleanSessionEnabled())
	opts.SetKeepAlive(time.Duration(c.cfg.KeepAliveSec) * time.Second)
	opts.SetAutoReconnect(true)
	opts.SetMaxReconnectInterval(DefaultMQTTReconnectInterval)
	opts.SetConnectRetryInterval(DefaultMQTTReconnectInterval)
	opts.SetConnectTimeout(timeout)
	opts.SetWriteTimeout(timeout)
	opts.SetDefaultPublishHandler(c.handleIncomingPublish)
	opts.SetOnConnectHandler(c.handleOnConnect)
	opts.SetConnectionLostHandler(func(_ mqtt.Client, err error) {
		logging.WarnS("multiplexed MQTT connection lost", "datasourceId", c.datasourceID, "broker", c.brokerURL, "err", err)
	})
	if c.isTLS {
		tlsCfg, tlsErr := BuildMQTTTLSConfig(c.cfg)
		if tlsErr != nil {
			return nil, fmt.Errorf("MQTT TLS 配置无效: %w", tlsErr)
		}
		opts.SetTLSConfig(tlsCfg)
	}

	cl := mqtt.NewClient(opts)
	token := cl.Connect()
	select {
	case <-token.Done():
		if err := token.Error(); err != nil {
			cl.Disconnect(50)
			return nil, fmt.Errorf("MQTT 连接失败 (%s): %w", c.brokerURL, err)
		}
	case <-ctx.Done():
		cl.Disconnect(50)
		return nil, fmt.Errorf("MQTT 连接超时 (%s): %w", c.brokerURL, ctx.Err())
	}

	c.mu.Lock()
	if c.closed {
		c.mu.Unlock()
		cl.Disconnect(50)
		return nil, fmt.Errorf("MQTT 客户端已关闭")
	}
	c.client = cl
	c.mu.Unlock()

	logging.V(1).InfoS("multiplexed MQTT client connected", "datasourceId", c.datasourceID, "broker", c.brokerURL)
	return cl, nil
}

// handleOnConnect restores all active topic subscriptions in batches of 20 (aligned with CDP re-subscribe-batch-size=20).
// Runs asynchronously so paho's internal OnConnect callback goroutine never blocks.
func (c *MultiplexedMQTTClient) handleOnConnect(cl mqtt.Client) {
	c.mu.RLock()
	if c.closed || len(c.topics) == 0 {
		c.mu.RUnlock()
		return
	}
	type subPair struct {
		filter string
		qos    byte
	}
	pairs := make([]subPair, 0, len(c.topics))
	for filter, slot := range c.topics {
		if slot.active() {
			pairs = append(pairs, subPair{filter: filter, qos: slot.desiredQoS()})
		}
	}
	c.mu.RUnlock()

	if len(pairs) == 0 {
		return
	}

	go func() {
		for start := 0; start < len(pairs); start += DefaultMQTTResubscribeBatchSize {
			end := start + DefaultMQTTResubscribeBatchSize
			if end > len(pairs) {
				end = len(pairs)
			}
			batch := make(map[string]byte, end-start)
			for _, p := range pairs[start:end] {
				batch[p.filter] = p.qos
			}
			tok := cl.SubscribeMultiple(batch, nil)
			if tok.WaitTimeout(DefaultMQTTConnectTimeout) && tok.Error() != nil {
				logging.WarnS("MQTT batch resubscribe failed",
					"datasourceId", c.datasourceID, "batchSize", len(batch), "err", tok.Error())
			}
		}
	}()
}

// handleIncomingPublish fans out each incoming PUBLISH packet once across all matching topic filters.
func (c *MultiplexedMQTTClient) handleIncomingPublish(_ mqtt.Client, msg mqtt.Message) {
	payloadCopy := append([]byte(nil), msg.Payload()...)
	item := MQTTMessage{
		Topic:      msg.Topic(),
		Payload:    payloadCopy,
		QoS:        msg.Qos(),
		Retained:   msg.Retained(),
		ReceivedAt: time.Now(),
	}

	c.mu.Lock()
	defer c.mu.Unlock()
	if c.closed {
		return
	}
	for filter, slot := range c.topics {
		if !MatchMQTTTopic(filter, item.Topic) {
			continue
		}
		cp := item
		slot.latest = &cp
		for _, ch := range slot.listeners {
			select {
			case ch <- item:
			default:
				// Drop oldest unread frame so real-time digital twin consumers always observe newest telemetry.
				select {
				case <-ch:
				default:
				}
				select {
				case ch <- item:
				default:
				}
			}
		}
	}
}

func (c *MultiplexedMQTTClient) subscribeBrokerTopic(ctx context.Context, cl mqtt.Client, filter string, qos byte) error {
	timeout := DefaultMQTTConnectTimeout
	if deadline, ok := ctx.Deadline(); ok {
		if rem := time.Until(deadline); rem > 0 && rem < timeout {
			timeout = rem
		}
	}
	tok := cl.Subscribe(filter, qos, nil)
	select {
	case <-tok.Done():
		if err := tok.Error(); err != nil {
			return fmt.Errorf("MQTT 订阅主题 %q 失败: %w", filter, err)
		}
		return nil
	case <-ctx.Done():
		return fmt.Errorf("MQTT 订阅主题 %q 超时: %w", filter, ctx.Err())
	}
}

// CachedLatest returns the most recent message matching topicFilter if already cached in memory.
func (c *MultiplexedMQTTClient) CachedLatest(topicFilter string) *MQTTMessage {
	filter := strings.TrimSpace(topicFilter)
	if filter == "" {
		return nil
	}
	c.mu.RLock()
	defer c.mu.RUnlock()
	if slot, ok := c.topics[filter]; ok && slot.latest != nil {
		cp := *slot.latest
		cp.Payload = append([]byte(nil), slot.latest.Payload...)
		return &cp
	}
	var newest *MQTTMessage
	for _, slot := range c.topics {
		if slot.latest == nil {
			continue
		}
		if MatchMQTTTopic(filter, slot.latest.Topic) {
			if newest == nil || slot.latest.ReceivedAt.After(newest.ReceivedAt) {
				cp := *slot.latest
				cp.Payload = append([]byte(nil), slot.latest.Payload...)
				newest = &cp
			}
		}
	}
	return newest
}

// Publish sends a payload to an MQTT topic using the shared multiplexed connection.
func (c *MultiplexedMQTTClient) Publish(ctx context.Context, topic string, payload []byte, qos int) error {
	cleanTopic := strings.TrimSpace(topic)
	if cleanTopic == "" {
		return response.ErrBadRequestI18n("datasource.mqtt_topic_required")
	}
	cl, err := c.ensureConnected(ctx)
	if err != nil {
		return response.ErrInternalI18n("datasource.mqtt_publish_failed", cleanTopic, err.Error())
	}
	tok := cl.Publish(cleanTopic, clampMQTTQoS(qos), false, payload)
	select {
	case <-tok.Done():
		if err := tok.Error(); err != nil {
			return response.ErrInternalI18n("datasource.mqtt_publish_failed", cleanTopic, err.Error())
		}
		return nil
	case <-ctx.Done():
		return response.ErrInternalI18n("datasource.mqtt_publish_timeout", cleanTopic, ctx.Err().Error())
	}
}

// Subscribe attaches a reference-counted stream subscriber for topicFilter on the shared MQTT connection.
func (c *MultiplexedMQTTClient) Subscribe(ctx context.Context, topicFilter string, qos int) (*MQTTTopicSubscription, error) {
	filter := strings.TrimSpace(topicFilter)
	if filter == "" {
		return nil, fmt.Errorf("MQTT topic 不能为空")
	}
	clampedQoS := clampMQTTQoS(qos)

	cl, err := c.ensureConnected(ctx)
	if err != nil {
		return nil, err
	}

	ch := make(chan MQTTMessage, DefaultMQTTSubscriberBuffer)
	c.mu.Lock()
	if c.closed {
		c.mu.Unlock()
		return nil, fmt.Errorf("MQTT 客户端已关闭")
	}
	c.nextSubID++
	subID := c.nextSubID
	slot, ok := c.topics[filter]
	if !ok {
		slot = &mqttTopicSlot{
			filter:         filter,
			qos:            clampedQoS,
			pinnedDatasets: make(map[string]byte),
			listeners:      make(map[uint64]chan MQTTMessage),
		}
		c.topics[filter] = slot
	}
	needBrokerSub := !slot.brokerSubscribed || clampedQoS > slot.qos
	if clampedQoS > slot.qos {
		slot.qos = clampedQoS
	}
	slot.listeners[subID] = ch
	var initialLatest *MQTTMessage
	if slot.latest != nil {
		cp := *slot.latest
		cp.Payload = append([]byte(nil), slot.latest.Payload...)
		initialLatest = &cp
	}
	c.mu.Unlock()

	if needBrokerSub {
		if err := c.subscribeBrokerTopic(ctx, cl, filter, clampedQoS); err != nil {
			c.detachListener(filter, subID)
			return nil, err
		}
		c.mu.Lock()
		if s, exists := c.topics[filter]; exists {
			s.brokerSubscribed = true
			if initialLatest == nil && s.latest != nil {
				cp := *s.latest
				cp.Payload = append([]byte(nil), s.latest.Payload...)
				initialLatest = &cp
			}
		}
		c.mu.Unlock()
	}

	return &MQTTTopicSubscription{
		C:      ch,
		latest: initialLatest,
		onClose: func() {
			c.detachListener(filter, subID)
		},
	}, nil
}

// PinDatasetTopic binds a persisted dataset's topic to the multiplexed client so multiple datasets
// share one MQTT connection and keep their latest message warm in memory.
func (c *MultiplexedMQTTClient) PinDatasetTopic(ctx context.Context, datasetID, topicFilter string, qos int) error {
	dID := strings.TrimSpace(datasetID)
	filter := strings.TrimSpace(topicFilter)
	if dID == "" || filter == "" {
		return nil
	}
	clampedQoS := clampMQTTQoS(qos)

	// Unpin previous topic if dataset changed its topic filter.
	c.mu.RLock()
	prevFilter, hadPrev := c.datasetTopics[dID]
	c.mu.RUnlock()
	if hadPrev && prevFilter != filter {
		c.UnpinDataset(dID)
	}

	cl, err := c.ensureConnected(ctx)
	if err != nil {
		return err
	}

	c.mu.Lock()
	if c.closed {
		c.mu.Unlock()
		return fmt.Errorf("MQTT 客户端已关闭")
	}
	c.datasetTopics[dID] = filter
	slot, ok := c.topics[filter]
	if !ok {
		slot = &mqttTopicSlot{
			filter:         filter,
			qos:            clampedQoS,
			pinnedDatasets: make(map[string]byte),
			listeners:      make(map[uint64]chan MQTTMessage),
		}
		c.topics[filter] = slot
	}
	slot.pinnedDatasets[dID] = clampedQoS
	desired := slot.desiredQoS()
	needBrokerSub := !slot.brokerSubscribed || desired > slot.qos
	slot.qos = desired
	c.mu.Unlock()

	if needBrokerSub {
		if err := c.subscribeBrokerTopic(ctx, cl, filter, desired); err != nil {
			c.UnpinDataset(dID)
			return err
		}
		c.mu.Lock()
		if s, exists := c.topics[filter]; exists {
			s.brokerSubscribed = true
		}
		c.mu.Unlock()
	}
	return nil
}

// UnpinDataset removes a dataset's topic subscription from the multiplexed client,
// unsubscribing from the Broker (and disconnecting if completely idle) when ref-count hits zero.
func (c *MultiplexedMQTTClient) UnpinDataset(datasetID string) {
	dID := strings.TrimSpace(datasetID)
	if dID == "" {
		return
	}
	var (
		unsubFilter      string
		disconnectClient mqtt.Client
		activeClient     mqtt.Client
	)
	c.mu.Lock()
	filter, ok := c.datasetTopics[dID]
	if ok {
		delete(c.datasetTopics, dID)
		if slot, exists := c.topics[filter]; exists {
			delete(slot.pinnedDatasets, dID)
			if !slot.active() {
				delete(c.topics, filter)
				if slot.brokerSubscribed {
					unsubFilter = filter
					activeClient = c.client
				}
			}
		}
	}
	if len(c.topics) == 0 && c.client != nil {
		disconnectClient = c.client
		c.client = nil
	}
	c.mu.Unlock()

	if unsubFilter != "" && activeClient != nil && disconnectClient == nil && activeClient.IsConnectionOpen() {
		go func() {
			tok := activeClient.Unsubscribe(unsubFilter)
			_ = tok.WaitTimeout(2 * time.Second)
		}()
	}
	if disconnectClient != nil {
		disconnectClient.Disconnect(100)
	}
}

func (c *MultiplexedMQTTClient) detachListener(filter string, subID uint64) {
	var (
		unsubFilter      string
		disconnectClient mqtt.Client
		activeClient     mqtt.Client
	)
	c.mu.Lock()
	if slot, exists := c.topics[filter]; exists {
		delete(slot.listeners, subID)
		if !slot.active() {
			delete(c.topics, filter)
			if slot.brokerSubscribed {
				unsubFilter = filter
				activeClient = c.client
			}
		}
	}
	if len(c.topics) == 0 && c.client != nil {
		disconnectClient = c.client
		c.client = nil
	}
	c.mu.Unlock()

	if unsubFilter != "" && activeClient != nil && disconnectClient == nil && activeClient.IsConnectionOpen() {
		go func() {
			tok := activeClient.Unsubscribe(unsubFilter)
			_ = tok.WaitTimeout(2 * time.Second)
		}()
	}
	if disconnectClient != nil {
		disconnectClient.Disconnect(100)
	}
}

// ActiveTopicCount returns the number of currently subscribed topic filters on this client.
func (c *MultiplexedMQTTClient) ActiveTopicCount() int {
	c.mu.RLock()
	defer c.mu.RUnlock()
	return len(c.topics)
}

// IsConnected reports whether the underlying MQTT TCP session is currently open.
func (c *MultiplexedMQTTClient) IsConnected() bool {
	c.mu.RLock()
	cl := c.client
	c.mu.RUnlock()
	return cl != nil && cl.IsConnectionOpen()
}

// Close disconnects the underlying MQTT connection and clears all multiplexed topic slots.
func (c *MultiplexedMQTTClient) Close() {
	c.mu.Lock()
	if c.closed {
		c.mu.Unlock()
		return
	}
	c.closed = true
	cl := c.client
	c.client = nil
	c.topics = make(map[string]*mqttTopicSlot)
	c.datasetTopics = make(map[string]string)
	c.mu.Unlock()

	if cl != nil {
		cl.Disconnect(100)
	}
}

// MatchMQTTTopic checks whether an incoming publish topic matches an MQTT topic filter (supporting + and # wildcards).
func MatchMQTTTopic(filter, topic string) bool {
	if filter == "" || topic == "" {
		return false
	}
	if filter == topic {
		return true
	}
	// Per MQTT 3.1.1 §4.7.2, topics beginning with '$' must not match root-level '+' or '#' filters.
	if strings.HasPrefix(topic, "$") && (strings.HasPrefix(filter, "+") || strings.HasPrefix(filter, "#")) {
		return false
	}
	fParts := strings.Split(filter, "/")
	tParts := strings.Split(topic, "/")

	for i, fp := range fParts {
		if fp == "#" {
			return i == len(fParts)-1
		}
		if i >= len(tParts) {
			return false
		}
		if fp != "+" && fp != tParts[i] {
			return false
		}
	}
	return len(tParts) == len(fParts)
}

// AcquireMQTTClient borrows the per-datasource multiplexed MQTT client from DefaultPoolManager.
func AcquireMQTTClient(ds *Datasource) (*MultiplexedMQTTClient, error) {
	return defaultPoolMgr.GetOrCreateMQTTClient(ds)
}

// UnpinMQTTDataset Across All Datasources removes a dataset's pinned topic subscription from any cached MQTT client.
func UnpinMQTTDataset(datasourceID, datasetID string) {
	defaultPoolMgr.UnpinMQTTDataset(datasourceID, datasetID)
}

// FetchMQTTTopicSample fetches a single live/retained MQTT message for dataset preview/execution:
//   - For persisted enabled datasources, checks the multiplexed client's latest-message cache first (0ms),
//     or temporarily attaches a listener to the multiplexed client for up to wait.
//   - For unpersisted or disabled datasources, uses an isolated ephemeral MQTT client (TmpMessageClientManager pattern)
//     so testing never pollutes or kicks active datasource connections.
func FetchMQTTTopicSample(ctx context.Context, ds *Datasource, topicFilter string, qos int, wait time.Duration) (*MQTTMessage, error) {
	if ds == nil {
		return nil, fmt.Errorf("数据源不能为空")
	}
	filter := strings.TrimSpace(topicFilter)
	if filter == "" {
		return nil, fmt.Errorf("MQTT topic 不能为空")
	}
	if wait <= 0 {
		wait = DefaultMQTTProbeWait
	}

	if strings.TrimSpace(ds.ID) != "" && ds.Status == StatusEnabled {
		muxClient, err := AcquireMQTTClient(ds)
		if err != nil {
			return nil, err
		}
		if cached := muxClient.CachedLatest(filter); cached != nil {
			return cached, nil
		}
		sub, err := muxClient.Subscribe(ctx, filter, qos)
		if err != nil {
			return nil, err
		}
		defer sub.Close()

		if lat := sub.Latest(); lat != nil {
			return lat, nil
		}
		timer := time.NewTimer(wait)
		defer timer.Stop()
		select {
		case msg := <-sub.C:
			return &msg, nil
		case <-timer.C:
			return muxClient.CachedLatest(filter), nil
		case <-ctx.Done():
			return nil, ctx.Err()
		}
	}

	return probeMQTTTopicIsolated(ctx, ds.Config, filter, clampMQTTQoS(qos), wait)
}

func probeMQTTTopicIsolated(ctx context.Context, rawCfg json.RawMessage, filter string, qos byte, wait time.Duration) (*MQTTMessage, error) {
	var cfg MQTTConfig
	if err := json.Unmarshal(rawCfg, &cfg); err != nil {
		return nil, fmt.Errorf("解析 MQTT 数据源配置失败: %w", err)
	}
	brokerURL, isTLS, err := NormalizeMQTTBrokerURL(cfg.BrokerURL)
	if err != nil {
		return nil, err
	}

	timeout := DefaultMQTTConnectTimeout
	if deadline, ok := ctx.Deadline(); ok {
		if rem := time.Until(deadline); rem > 0 && rem < timeout {
			timeout = rem
		}
	}

	msgCh := make(chan MQTTMessage, 1)
	opts := mqtt.NewClientOptions()
	opts.AddBroker(brokerURL)
	opts.SetClientID("twin-mqtt-tmp-" + strings.ToLower(ulid.Make().String()))
	opts.SetUsername(strings.TrimSpace(cfg.Username))
	opts.SetPassword(cfg.Password)
	opts.SetCleanSession(true)
	opts.SetAutoReconnect(false)
	opts.SetConnectRetry(false)
	opts.SetConnectTimeout(timeout)
	opts.SetWriteTimeout(timeout)
	opts.SetKeepAlive(time.Duration(DefaultMQTTKeepAliveSec) * time.Second)
	if isTLS {
		tlsCfg, tlsErr := BuildMQTTTLSConfig(cfg)
		if tlsErr != nil {
			return nil, fmt.Errorf("MQTT TLS 配置无效: %w", tlsErr)
		}
		opts.SetTLSConfig(tlsCfg)
	}

	cl := mqtt.NewClient(opts)
	connTok := cl.Connect()
	select {
	case <-connTok.Done():
		if err := connTok.Error(); err != nil {
			cl.Disconnect(50)
			return nil, fmt.Errorf("MQTT 临时连接失败 (%s): %w", brokerURL, err)
		}
	case <-ctx.Done():
		cl.Disconnect(50)
		return nil, ctx.Err()
	}
	defer cl.Disconnect(50)

	subTok := cl.Subscribe(filter, qos, func(_ mqtt.Client, m mqtt.Message) {
		cp := append([]byte(nil), m.Payload()...)
		select {
		case msgCh <- MQTTMessage{
			Topic:      m.Topic(),
			Payload:    cp,
			QoS:        m.Qos(),
			Retained:   m.Retained(),
			ReceivedAt: time.Now(),
		}:
		default:
		}
	})
	select {
	case <-subTok.Done():
		if err := subTok.Error(); err != nil {
			return nil, fmt.Errorf("MQTT 临时订阅 %q 失败: %w", filter, err)
		}
	case <-ctx.Done():
		return nil, ctx.Err()
	}

	timer := time.NewTimer(wait)
	defer timer.Stop()
	select {
	case msg := <-msgCh:
		return &msg, nil
	case <-timer.C:
		return nil, nil
	case <-ctx.Done():
		return nil, ctx.Err()
	}
}
