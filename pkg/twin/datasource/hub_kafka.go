package datasource

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"strings"
	"sync"
	"time"

	"github.com/oklog/ulid/v2"
	"github.com/segmentio/kafka-go"

	"harns-platform/pkg/twin/logging"
)

// Default Kafka multiplexing and probe parameters aligned with CDP KafkaClientManager:
//   - max message size: 10 MiB
//   - dial timeout: 5s
const (
	DefaultKafkaDialTimeout      = 5 * time.Second
	DefaultKafkaProbeWait        = 1500 * time.Millisecond
	DefaultKafkaSubscriberBuffer = 32
	DefaultKafkaMaxMessageBytes  = 10 << 20 // 10 MiB
	maxKafkaInspectedPartitions  = 16
)

// KafkaMessage represents a single record received from a Kafka topic.
type KafkaMessage struct {
	Topic      string
	Partition  int
	Offset     int64
	Key        []byte
	Payload    []byte
	ReceivedAt time.Time
}

// KafkaTopicSubscription is a reference-counted stream handle for a subscriber on a multiplexed Kafka topic loop.
type KafkaTopicSubscription struct {
	C         <-chan KafkaMessage
	latest    *KafkaMessage
	closeOnce sync.Once
	onClose   func()
}

// Latest returns the cached latest message already available when subscribing (if any).
func (s *KafkaTopicSubscription) Latest() *KafkaMessage {
	return s.latest
}

// Close detaches this subscriber and stops the underlying topic reader loop if no subscribers or pinned datasets remain.
func (s *KafkaTopicSubscription) Close() {
	s.closeOnce.Do(func() {
		if s.onClose != nil {
			s.onClose()
		}
	})
}

type kafkaTopicStream struct {
	key            string
	topic          string
	groupID        string
	startOffset    int64
	cancel         context.CancelFunc
	done           chan struct{}
	pinnedDatasets map[string]struct{}
	listeners      map[uint64]chan KafkaMessage
	latest         *KafkaMessage
}

func (s *kafkaTopicStream) active() bool {
	return len(s.pinnedDatasets) > 0 || len(s.listeners) > 0
}

// MultiplexedKafkaClient maintains a single shared *kafka.Dialer and *kafka.Transport per Kafka Datasource
// (multiplexing broker TCP connections across topics) and fans out shared per-topic consumer loops to
// multiple datasets and runtime subscribers.
type MultiplexedKafkaClient struct {
	datasourceID string
	fingerprint  string
	cfg          KafkaConfig
	brokers      []string
	dialer       *kafka.Dialer
	transport    *kafka.Transport

	mu             sync.RWMutex
	closed         bool
	nextSubID      uint64
	streams        map[string]*kafkaTopicStream
	datasetStreams map[string]string
}

func newMultiplexedKafkaClient(datasourceID, fingerprint string, cfg KafkaConfig) (*MultiplexedKafkaClient, error) {
	brokers, err := NormalizeKafkaBrokers(cfg.Brokers)
	if err != nil {
		return nil, err
	}
	clientID := strings.TrimSpace(cfg.ClientID)
	if clientID == "" {
		suffix := strings.ToLower(ulid.Make().String())
		if len(suffix) > 10 {
			suffix = suffix[len(suffix)-10:]
		}
		clientID = "twin-kafka-" + suffix
	}
	dialer, mechanism, tlsCfg, err := BuildKafkaDialer(cfg, clientID, DefaultKafkaDialTimeout)
	if err != nil {
		return nil, err
	}
	tr := &kafka.Transport{
		ClientID:    clientID,
		DialTimeout: DefaultKafkaDialTimeout,
		IdleTimeout: 90 * time.Second,
		SASL:        mechanism,
		TLS:         tlsCfg,
	}
	return &MultiplexedKafkaClient{
		datasourceID:   datasourceID,
		fingerprint:    fingerprint,
		cfg:            cfg,
		brokers:        brokers,
		dialer:         dialer,
		transport:      tr,
		streams:        make(map[string]*kafkaTopicStream),
		datasetStreams: make(map[string]string),
	}, nil
}

func buildKafkaStreamKey(topic, groupID string) (string, string, int64) {
	cleanTopic := strings.TrimSpace(topic)
	cleanGroup := strings.TrimSpace(groupID)
	return cleanTopic + "|" + cleanGroup, cleanGroup, kafka.LastOffset
}

// CachedLatest returns the latest cached message for topic across any active multiplexed stream on this datasource.
func (c *MultiplexedKafkaClient) CachedLatest(topic string) *KafkaMessage {
	cleanTopic := strings.TrimSpace(topic)
	if cleanTopic == "" {
		return nil
	}
	c.mu.RLock()
	defer c.mu.RUnlock()
	var newest *KafkaMessage
	for _, st := range c.streams {
		if st.topic != cleanTopic || st.latest == nil {
			continue
		}
		if newest == nil || st.latest.ReceivedAt.After(newest.ReceivedAt) {
			cp := *st.latest
			cp.Payload = append([]byte(nil), st.latest.Payload...)
			cp.Key = append([]byte(nil), st.latest.Key...)
			newest = &cp
		}
	}
	return newest
}

func (c *MultiplexedKafkaClient) resolveEffectiveGroupID(overrideGroupID string) string {
	if g := strings.TrimSpace(overrideGroupID); g != "" {
		return g
	}
	if g := strings.TrimSpace(c.cfg.GroupID); g != "" {
		return g
	}
	if c.datasourceID != "" && !strings.HasPrefix(c.datasourceID, "anon:") {
		return "twin-kafka-group-" + strings.ToLower(c.datasourceID)
	}
	return ""
}

func (c *MultiplexedKafkaClient) getOrStartStreamLocked(topic, groupID string) *kafkaTopicStream {
	effGroup := c.resolveEffectiveGroupID(groupID)
	key, cleanGroup, startOffset := buildKafkaStreamKey(topic, effGroup)
	if st, ok := c.streams[key]; ok {
		return st
	}
	streamCtx, cancel := context.WithCancel(context.Background())
	done := make(chan struct{})
	st := &kafkaTopicStream{
		key:            key,
		topic:          strings.TrimSpace(topic),
		groupID:        cleanGroup,
		startOffset:    startOffset,
		cancel:         cancel,
		done:           done,
		pinnedDatasets: make(map[string]struct{}),
		listeners:      make(map[uint64]chan KafkaMessage),
	}
	c.streams[key] = st
	go c.runTopicStream(streamCtx, st)
	return st
}

func (c *MultiplexedKafkaClient) runTopicStream(ctx context.Context, st *kafkaTopicStream) {
	defer close(st.done)

	rcfg := kafka.ReaderConfig{
		Brokers:     c.brokers,
		Topic:       st.topic,
		Dialer:      c.dialer,
		MinBytes:    1,
		MaxBytes:    DefaultKafkaMaxMessageBytes,
		MaxWait:     500 * time.Millisecond,
		StartOffset: st.startOffset,
	}
	if st.groupID != "" {
		rcfg.GroupID = st.groupID
	} else {
		rcfg.Partition = 0
	}

	reader := kafka.NewReader(rcfg)
	defer func() { _ = reader.Close() }()
	if st.groupID == "" && st.startOffset == kafka.LastOffset {
		_ = reader.SetOffset(kafka.LastOffset)
	}

	backoff := 500 * time.Millisecond
	for {
		msg, err := reader.ReadMessage(ctx)
		if err != nil {
			if ctx.Err() != nil || errors.Is(err, context.Canceled) {
				return
			}
			logging.V(2).InfoS("multiplexed Kafka reader retrying",
				"datasourceId", c.datasourceID, "topic", st.topic, "err", err)
			select {
			case <-ctx.Done():
				return
			case <-time.After(backoff):
			}
			if backoff < 10*time.Second {
				backoff *= 2
			}
			continue
		}
		backoff = 500 * time.Millisecond

		item := KafkaMessage{
			Topic:      msg.Topic,
			Partition:  msg.Partition,
			Offset:     msg.Offset,
			Key:        append([]byte(nil), msg.Key...),
			Payload:    append([]byte(nil), msg.Value...),
			ReceivedAt: time.Now(),
		}

		c.mu.Lock()
		if !c.closed {
			if cur, exists := c.streams[st.key]; exists && cur == st {
				cp := item
				cur.latest = &cp
				for _, ch := range cur.listeners {
					select {
					case ch <- item:
					default:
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
		c.mu.Unlock()
	}
}

// Subscribe attaches a reference-counted stream subscriber to the shared Kafka topic consumer loop.
func (c *MultiplexedKafkaClient) Subscribe(topic, groupID string) (*KafkaTopicSubscription, error) {
	cleanTopic := strings.TrimSpace(topic)
	if cleanTopic == "" {
		return nil, fmt.Errorf("Kafka topic 不能为空")
	}

	ch := make(chan KafkaMessage, DefaultKafkaSubscriberBuffer)
	c.mu.Lock()
	if c.closed {
		c.mu.Unlock()
		return nil, fmt.Errorf("Kafka 客户端已关闭")
	}
	c.nextSubID++
	subID := c.nextSubID
	st := c.getOrStartStreamLocked(cleanTopic, groupID)
	st.listeners[subID] = ch
	streamKey := st.key

	var initialLatest *KafkaMessage
	if st.latest != nil {
		cp := *st.latest
		cp.Payload = append([]byte(nil), st.latest.Payload...)
		cp.Key = append([]byte(nil), st.latest.Key...)
		initialLatest = &cp
	}
	c.mu.Unlock()

	return &KafkaTopicSubscription{
		C:      ch,
		latest: initialLatest,
		onClose: func() {
			c.detachStreamListener(streamKey, subID)
		},
	}, nil
}

// PinDatasetTopic binds an active persisted Kafka dataset to a shared topic stream on this datasource.
func (c *MultiplexedKafkaClient) PinDatasetTopic(datasetID, topic, groupID string) {
	dID := strings.TrimSpace(datasetID)
	cleanTopic := strings.TrimSpace(topic)
	if dID == "" || cleanTopic == "" {
		return
	}

	var stopStream *kafkaTopicStream
	c.mu.Lock()
	if c.closed {
		c.mu.Unlock()
		return
	}
	effGroup := c.resolveEffectiveGroupID(groupID)
	targetKey, _, _ := buildKafkaStreamKey(cleanTopic, effGroup)
	if prevKey, hadPrev := c.datasetStreams[dID]; hadPrev && prevKey != targetKey {
		if prevSt, exists := c.streams[prevKey]; exists {
			delete(prevSt.pinnedDatasets, dID)
			if !prevSt.active() {
				delete(c.streams, prevKey)
				stopStream = prevSt
			}
		}
	}
	st := c.getOrStartStreamLocked(cleanTopic, groupID)
	st.pinnedDatasets[dID] = struct{}{}
	c.datasetStreams[dID] = st.key
	c.mu.Unlock()

	if stopStream != nil {
		stopStream.cancel()
	}
}

// UnpinDataset detaches a dataset from its multiplexed Kafka topic stream and stops the reader if unused.
func (c *MultiplexedKafkaClient) UnpinDataset(datasetID string) {
	dID := strings.TrimSpace(datasetID)
	if dID == "" {
		return
	}
	var stopStream *kafkaTopicStream
	c.mu.Lock()
	if key, ok := c.datasetStreams[dID]; ok {
		delete(c.datasetStreams, dID)
		if st, exists := c.streams[key]; exists {
			delete(st.pinnedDatasets, dID)
			if !st.active() {
				delete(c.streams, key)
				stopStream = st
			}
		}
	}
	c.mu.Unlock()

	if stopStream != nil {
		stopStream.cancel()
	}
}

func (c *MultiplexedKafkaClient) detachStreamListener(streamKey string, subID uint64) {
	var stopStream *kafkaTopicStream
	c.mu.Lock()
	if st, exists := c.streams[streamKey]; exists {
		delete(st.listeners, subID)
		if !st.active() {
			delete(c.streams, streamKey)
			stopStream = st
		}
	}
	c.mu.Unlock()

	if stopStream != nil {
		stopStream.cancel()
	}
}

// ActiveStreamCount returns the number of active multiplexed Kafka topic reader loops.
func (c *MultiplexedKafkaClient) ActiveStreamCount() int {
	c.mu.RLock()
	defer c.mu.RUnlock()
	return len(c.streams)
}

// Transport returns the shared pooled *kafka.Transport for this datasource.
func (c *MultiplexedKafkaClient) Transport() *kafka.Transport {
	return c.transport
}

// Close stops all active topic reader loops and closes idle pooled connections on the shared Transport.
func (c *MultiplexedKafkaClient) Close() {
	c.mu.Lock()
	if c.closed {
		c.mu.Unlock()
		return
	}
	c.closed = true
	toStop := make([]*kafkaTopicStream, 0, len(c.streams))
	for k, st := range c.streams {
		toStop = append(toStop, st)
		delete(c.streams, k)
	}
	c.datasetStreams = make(map[string]string)
	c.mu.Unlock()

	for _, st := range toStop {
		st.cancel()
		select {
		case <-st.done:
		case <-time.After(2 * time.Second):
		}
	}
	if c.transport != nil {
		c.transport.CloseIdleConnections()
	}
}

// AcquireKafkaClient borrows the per-datasource multiplexed Kafka client from DefaultPoolManager.
func AcquireKafkaClient(ds *Datasource) (*MultiplexedKafkaClient, error) {
	return defaultPoolMgr.GetOrCreateKafkaClient(ds)
}

// UnpinKafkaDataset removes a dataset's pinned topic stream from any cached Kafka client.
func UnpinKafkaDataset(datasourceID, datasetID string) {
	defaultPoolMgr.UnpinKafkaDataset(datasourceID, datasetID)
}

// PublishKafkaMessage publishes one message to a Kafka topic using the datasource's broker/auth/TLS settings.
func PublishKafkaMessage(ctx context.Context, ds *Datasource, topic string, payload []byte) error {
	if ds == nil {
		return fmt.Errorf("Kafka 数据源为空")
	}
	cleanTopic := strings.TrimSpace(topic)
	if cleanTopic == "" {
		return fmt.Errorf("Kafka topic 不能为空")
	}
	var cfg KafkaConfig
	if err := json.Unmarshal(ds.Config, &cfg); err != nil {
		return fmt.Errorf("解析 Kafka 数据源配置失败: %w", err)
	}
	brokers, err := NormalizeKafkaBrokers(cfg.Brokers)
	if err != nil {
		return err
	}
	clientID := strings.TrimSpace(cfg.ClientID)
	if clientID == "" {
		suffix := strings.ToLower(ulid.Make().String())
		if len(suffix) > 10 {
			suffix = suffix[len(suffix)-10:]
		}
		clientID = "twin-kafka-producer-" + suffix
	}
	_, mechanism, tlsCfg, err := BuildKafkaDialer(cfg, clientID, DefaultKafkaDialTimeout)
	if err != nil {
		return err
	}
	writer := &kafka.Writer{
		Addr:         kafka.TCP(brokers...),
		Topic:        cleanTopic,
		RequiredAcks: kafka.RequireOne,
		BatchTimeout: 10 * time.Millisecond,
		WriteTimeout: 10 * time.Second,
		Transport: &kafka.Transport{
			ClientID:    clientID,
			DialTimeout: DefaultKafkaDialTimeout,
			IdleTimeout: 90 * time.Second,
			SASL:        mechanism,
			TLS:         tlsCfg,
		},
	}
	defer func() { _ = writer.Close() }()
	if err := writer.WriteMessages(ctx, kafka.Message{Value: payload}); err != nil {
		return fmt.Errorf("Kafka 发布主题 %q 失败: %w", cleanTopic, err)
	}
	return nil
}

// FetchKafkaTopicSample retrieves a sample Kafka message for dataset preview/execution with strict test isolation:
//  1. Checks if the datasource's multiplexed client already has a warm cached message for topic (0ms hit).
//  2. Otherwise performs an isolated, group-less direct partition inspection (LookupPartitions -> ReadOffsets ->
//     read lastOffset-1 or wait briefly if empty) WITHOUT joining any Consumer Group, so dataset testing never
//     triggers Consumer Group Rebalance or steals/commits production consumer offsets.
func FetchKafkaTopicSample(ctx context.Context, ds *Datasource, topic string, wait time.Duration) (*KafkaMessage, error) {
	if ds == nil {
		return nil, fmt.Errorf("数据源不能为空")
	}
	cleanTopic := strings.TrimSpace(topic)
	if cleanTopic == "" {
		return nil, fmt.Errorf("Kafka topic 不能为空")
	}
	if wait <= 0 {
		wait = DefaultKafkaProbeWait
	}

	var (
		dialer    *kafka.Dialer
		transport *kafka.Transport
		brokers   []string
	)
	if strings.TrimSpace(ds.ID) != "" && ds.Status == StatusEnabled {
		muxClient, err := AcquireKafkaClient(ds)
		if err != nil {
			return nil, err
		}
		if cached := muxClient.CachedLatest(cleanTopic); cached != nil {
			return cached, nil
		}
		dialer = muxClient.dialer
		transport = muxClient.transport
		brokers = muxClient.brokers
	} else {
		var cfg KafkaConfig
		if err := json.Unmarshal(ds.Config, &cfg); err != nil {
			return nil, fmt.Errorf("解析 Kafka 数据源配置失败: %w", err)
		}
		normBrokers, err := NormalizeKafkaBrokers(cfg.Brokers)
		if err != nil {
			return nil, err
		}
		probeID := "twin-kafka-tmp-" + strings.ToLower(ulid.Make().String())
		d, mech, tlsCfg, err := BuildKafkaDialer(cfg, probeID, DefaultKafkaDialTimeout)
		if err != nil {
			return nil, err
		}
		tr := &kafka.Transport{
			ClientID:    probeID,
			DialTimeout: DefaultKafkaDialTimeout,
			SASL:        mech,
			TLS:         tlsCfg,
		}
		defer tr.CloseIdleConnections()
		dialer = d
		transport = tr
		brokers = normBrokers
	}

	return readLatestFromKafkaPartitions(ctx, dialer, transport, brokers, cleanTopic, wait)
}

func readLatestFromKafkaPartitions(
	ctx context.Context,
	dialer *kafka.Dialer,
	transport *kafka.Transport,
	brokers []string,
	topic string,
	wait time.Duration,
) (*KafkaMessage, error) {
	var (
		partitions []kafka.Partition
		activeAddr string
		lastErr    error
	)
	for _, b := range brokers {
		parts, err := dialer.LookupPartitions(ctx, "tcp", b, topic)
		if err != nil {
			lastErr = err
			continue
		}
		partitions = parts
		activeAddr = b
		lastErr = nil
		break
	}
	if lastErr != nil {
		return nil, fmt.Errorf("Kafka 查询主题 %q 分区元数据失败: %w", topic, lastErr)
	}
	if len(partitions) == 0 {
		return nil, nil
	}
	if len(partitions) > maxKafkaInspectedPartitions {
		partitions = partitions[:maxKafkaInspectedPartitions]
	}

	targetPart := partitions[0]
	targetOffset := int64(-1)
	var fallbackEmptyOffset int64

	for i, p := range partitions {
		pConn, err := dialer.DialPartition(ctx, "tcp", activeAddr, p)
		if err != nil {
			lastErr = err
			continue
		}
		if deadline, ok := ctx.Deadline(); ok {
			_ = pConn.SetDeadline(deadline)
		} else {
			_ = pConn.SetDeadline(time.Now().Add(DefaultKafkaDialTimeout))
		}
		first, last, offErr := pConn.ReadOffsets()
		_ = pConn.Close()
		if offErr != nil {
			lastErr = offErr
			continue
		}
		if i == 0 {
			fallbackEmptyOffset = last
		}
		if last > first {
			targetPart = p
			targetOffset = last - 1
			break
		}
	}

	// If existing messages are available in a partition, read the newest record immediately without waiting.
	if targetOffset >= 0 {
		return readSinglePartitionMessage(ctx, transport, targetPart, topic, targetOffset, DefaultKafkaDialTimeout)
	}

	// If every partition is currently empty, wait up to `wait` for a live message to arrive on partition 0.
	if wait <= 0 {
		return nil, nil
	}
	waitCtx, cancel := context.WithTimeout(ctx, wait)
	defer cancel()
	msg, err := readSinglePartitionMessage(waitCtx, transport, partitions[0], topic, fallbackEmptyOffset, wait)
	if err != nil {
		if errors.Is(err, context.DeadlineExceeded) || waitCtx.Err() == context.DeadlineExceeded {
			// Distinguish parent context timeout from empty-topic probe wait timeout.
			if ctx.Err() != nil {
				return nil, ctx.Err()
			}
			return nil, nil
		}
		return nil, err
	}
	return msg, nil
}

func readSinglePartitionMessage(
	ctx context.Context,
	transport *kafka.Transport,
	part kafka.Partition,
	topic string,
	offset int64,
	maxWait time.Duration,
) (*KafkaMessage, error) {
	leaderAddr := fmt.Sprintf("%s:%d", part.Leader.Host, part.Leader.Port)
	client := &kafka.Client{
		Addr:      kafka.TCP(leaderAddr),
		Timeout:   maxWait,
		Transport: transport,
	}
	resp, err := client.Fetch(ctx, &kafka.FetchRequest{
		Topic:     topic,
		Partition: part.ID,
		Offset:    offset,
		MinBytes:  1,
		MaxBytes:  DefaultKafkaMaxMessageBytes,
		MaxWait:   maxWait,
	})
	if err != nil {
		if isTimeoutError(err) {
			return nil, context.DeadlineExceeded
		}
		return nil, fmt.Errorf("读取 Kafka 分区消息失败 (%s): %w", leaderAddr, err)
	}
	if resp.Error != nil {
		return nil, fmt.Errorf("Kafka Fetch 返回错误: %w", resp.Error)
	}
	if resp.Records == nil {
		return nil, context.DeadlineExceeded
	}
	if closer, ok := any(resp.Records).(io.Closer); ok {
		defer func() { _ = closer.Close() }()
	}

	for {
		rec, readErr := resp.Records.ReadRecord()
		if readErr != nil {
			if errors.Is(readErr, io.EOF) {
				return nil, context.DeadlineExceeded
			}
			return nil, readErr
		}
		if rec.Offset < offset {
			continue
		}
		var keyBytes, valBytes []byte
		if rec.Key != nil {
			keyBytes, _ = io.ReadAll(rec.Key)
		}
		if rec.Value != nil {
			valBytes, _ = io.ReadAll(rec.Value)
		}
		return &KafkaMessage{
			Topic:      topic,
			Partition:  part.ID,
			Offset:     rec.Offset,
			Key:        keyBytes,
			Payload:    valBytes,
			ReceivedAt: time.Now(),
		}, nil
	}
}

func isTimeoutError(err error) bool {
	if err == nil {
		return false
	}
	var netErr interface{ Timeout() bool }
	if errors.As(err, &netErr) && netErr.Timeout() {
		return true
	}
	return errors.Is(err, context.DeadlineExceeded)
}
