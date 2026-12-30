package dataset

import (
	"context"
	"encoding/json"
	"fmt"
	"strings"
	"sync"
	"time"

	"harns-platform/pkg/twin/datasource"
	"harns-platform/pkg/twin/logging"
)

const (
	kafkaSchemaSyncGroupPrefix = "twin-schema-sync-"
	kafkaSchemaReconcileEvery  = 15 * time.Second
)

// KafkaSyncOptions controls which outputs the Kafka dataset watcher produces.
type KafkaSyncOptions struct {
	// SyncSchema persists newly discovered fields into dataset.fields_schema (Studio).
	SyncSchema bool
	// UpdateSnapshot maintains the latest-value cache used by Runtime dataset execution.
	UpdateSnapshot bool
}

// KafkaDatasetSyncManager maintains long-lived Kafka topic watchers for datasets
// with autoSyncSchema enabled.
type KafkaDatasetSyncManager struct {
	svc  *Service
	opts KafkaSyncOptions

	mu       sync.Mutex
	ctx      context.Context
	cancel   context.CancelFunc
	wake     chan struct{}
	watchers map[string]*kafkaDatasetWatcher
	wg       sync.WaitGroup
}

type kafkaDatasetWatcher struct {
	datasetID    string
	datasourceID string
	topic        string
	snapshotKey  string
	fingerprint  string
	cancel       context.CancelFunc
	done         chan struct{}
}

func NewKafkaDatasetSyncManager(svc *Service, opts KafkaSyncOptions) *KafkaDatasetSyncManager {
	return &KafkaDatasetSyncManager{
		svc:      svc,
		opts:     opts,
		watchers: make(map[string]*kafkaDatasetWatcher),
	}
}

func (m *KafkaDatasetSyncManager) Start(parent context.Context) {
	if m == nil || m.svc == nil {
		return
	}
	m.mu.Lock()
	if m.cancel != nil {
		m.mu.Unlock()
		return
	}
	ctx, cancel := context.WithCancel(parent)
	m.ctx = ctx
	m.cancel = cancel
	m.wake = make(chan struct{}, 1)
	m.mu.Unlock()

	m.wg.Add(1)
	go func() {
		defer m.wg.Done()
		reconcile := func() {
			if err := m.reconcile(ctx); err != nil && ctx.Err() == nil {
				logging.WarnS("kafka schema sync reconcile failed", "err", err)
			}
		}
		reconcile()
		ticker := time.NewTicker(kafkaSchemaReconcileEvery)
		defer ticker.Stop()
		for {
			select {
			case <-ctx.Done():
				return
			case <-m.wake:
				reconcile()
			case <-ticker.C:
				reconcile()
			}
		}
	}()
}

func (m *KafkaDatasetSyncManager) Stop() {
	if m == nil {
		return
	}
	m.mu.Lock()
	cancel := m.cancel
	m.cancel = nil
	m.ctx = nil
	m.mu.Unlock()
	if cancel != nil {
		cancel()
	}
	m.wg.Wait()

	m.mu.Lock()
	watchers := make([]*kafkaDatasetWatcher, 0, len(m.watchers))
	for id, w := range m.watchers {
		watchers = append(watchers, w)
		delete(m.watchers, id)
	}
	m.mu.Unlock()
	for _, w := range watchers {
		clearKafkaSnapshot(w.snapshotKey)
	}
}

// Notify asks the manager to reconcile watchers immediately.
func (m *KafkaDatasetSyncManager) Notify() {
	if m == nil {
		return
	}
	m.mu.Lock()
	wake := m.wake
	m.mu.Unlock()
	if wake == nil {
		return
	}
	select {
	case wake <- struct{}{}:
	default:
	}
}

type kafkaWatchTarget struct {
	dataset     *Dataset
	datasource  *datasource.Datasource
	queryConfig KafkaQueryConfig
	topic       string
	fingerprint string
	snapshotKey string
}

func (m *KafkaDatasetSyncManager) reconcile(ctx context.Context) error {
	if m == nil || m.svc == nil || m.svc.store == nil || m.svc.dsSvc == nil {
		return nil
	}
	items, _, err := m.svc.store.List(ctx, ListQuery{
		Type:   datasource.TypeKafka,
		Status: "1",
	})
	if err != nil {
		return err
	}
	desired := make(map[string]kafkaWatchTarget)
	dsCache := make(map[string]*datasource.Datasource)
	for _, d := range items {
		if d == nil || d.Purpose == PurposeControl {
			continue
		}
		ds, ok := dsCache[d.DatasourceID]
		if !ok {
			loaded, getErr := m.svc.dsSvc.GetByID(ctx, d.DatasourceID)
			if getErr != nil {
				continue
			}
			ds = loaded
			dsCache[d.DatasourceID] = ds
		}
		if ds == nil || ds.Status != datasource.StatusEnabled {
			continue
		}
		var qCfg KafkaQueryConfig
		if err := json.Unmarshal(d.QueryConfig, &qCfg); err != nil {
			continue
		}
		if !qCfg.AutoSyncSchema {
			continue
		}
		topic := strings.TrimSpace(qCfg.Topic)
		if topic == "" {
			continue
		}
		fp := fmt.Sprintf("%s|%s|%s", d.QueryConfig, ds.Config, ds.ID)
		desired[d.ID] = kafkaWatchTarget{
			dataset:     d,
			datasource:  ds,
			queryConfig: qCfg,
			topic:       topic,
			fingerprint: fp,
			snapshotKey: kafkaSnapshotKey(ds.ID, topic, qCfg.ResponsePath, qCfg.TransformScript),
		}
	}

	var stopped []*kafkaDatasetWatcher
	m.mu.Lock()
	for id, w := range m.watchers {
		target, ok := desired[id]
		if !ok || target.fingerprint != w.fingerprint {
			delete(m.watchers, id)
			w.cancel()
			stopped = append(stopped, w)
		}
	}
	m.mu.Unlock()
	for _, w := range stopped {
		select {
		case <-w.done:
		case <-ctx.Done():
		}
		clearKafkaSnapshot(w.snapshotKey)
		if ctx.Err() != nil {
			return nil
		}
	}

	m.mu.Lock()
	if m.ctx == nil {
		m.mu.Unlock()
		return nil
	}
	for id, target := range desired {
		if _, exists := m.watchers[id]; exists {
			continue
		}
		watchCtx, cancel := context.WithCancel(m.ctx)
		w := &kafkaDatasetWatcher{
			datasetID:    id,
			datasourceID: target.datasource.ID,
			topic:        target.topic,
			snapshotKey:  target.snapshotKey,
			fingerprint:  target.fingerprint,
			cancel:       cancel,
			done:         make(chan struct{}),
		}
		m.watchers[id] = w
		m.wg.Add(1)
		go func() {
			defer m.wg.Done()
			defer close(w.done)
			m.runWatcher(watchCtx, w, target)
		}()
	}
	m.mu.Unlock()
	return nil
}

func (m *KafkaDatasetSyncManager) runWatcher(ctx context.Context, w *kafkaDatasetWatcher, target kafkaWatchTarget) {
	var fields []FieldSchema
	if m.opts.SyncSchema {
		if latest, err := m.svc.store.GetByID(ctx, w.datasetID); err == nil && latest != nil {
			fields = latest.FieldsSchema
		}
	}
	groupID := kafkaSchemaSyncGroupPrefix + strings.ToLower(w.datasetID)
	for {
		if ctx.Err() != nil {
			return
		}
		client, err := datasource.AcquireKafkaClient(target.datasource)
		if err != nil {
			logging.WarnS("kafka schema sync acquire client failed", "datasetId", w.datasetID, "err", err)
			if !waitKafkaRetry(ctx) {
				return
			}
			continue
		}
		sub, err := client.Subscribe(w.topic, groupID)
		if err != nil {
			logging.WarnS("kafka schema sync subscribe failed", "datasetId", w.datasetID, "topic", w.topic, "err", err)
			if !waitKafkaRetry(ctx) {
				return
			}
			continue
		}
		if latest := sub.Latest(); latest != nil {
			fields = m.processKafkaMessage(ctx, w, target.queryConfig, *latest, fields)
		}
		closed := false
		for !closed {
			select {
			case <-ctx.Done():
				sub.Close()
				return
			case msg, ok := <-sub.C:
				if !ok {
					closed = true
					break
				}
				fields = m.processKafkaMessage(ctx, w, target.queryConfig, msg, fields)
			}
		}
		sub.Close()
		if !waitKafkaRetry(ctx) {
			return
		}
	}
}

func waitKafkaRetry(ctx context.Context) bool {
	timer := time.NewTimer(3 * time.Second)
	defer timer.Stop()
	select {
	case <-ctx.Done():
		return false
	case <-timer.C:
		return true
	}
}

func (m *KafkaDatasetSyncManager) processKafkaMessage(
	ctx context.Context,
	w *kafkaDatasetWatcher,
	qCfg KafkaQueryConfig,
	msg datasource.KafkaMessage,
	fields []FieldSchema,
) []FieldSchema {
	data, err := decodeStreamPayload(msg.Payload, strings.TrimSpace(qCfg.ResponsePath), strings.TrimSpace(qCfg.TransformScript), map[string]any{
		"topic":     msg.Topic,
		"partition": msg.Partition,
		"offset":    msg.Offset,
		"value":     string(msg.Payload),
	})
	if err != nil {
		logging.WarnS("kafka schema sync parse failed", "datasetId", w.datasetID, "topic", w.topic, "err", err)
		return fields
	}
	if m.opts.UpdateSnapshot {
		kafkaSnapshotCache.Merge(w.snapshotKey, data)
	}
	if !m.opts.SyncSchema {
		return fields
	}
	shape, inferred, _ := InferSchema(data)
	if len(inferred) == 0 {
		return fields
	}
	merged, changed := mergeKafkaSchemaFields(fields, inferred)
	if !changed {
		return fields
	}
	latest, err := m.svc.store.GetByID(ctx, w.datasetID)
	if err != nil {
		logging.WarnS("kafka auto schema reload dataset failed", "datasetId", w.datasetID, "err", err)
		return fields
	}
	if latest == nil {
		return fields
	}
	fields = latest.FieldsSchema
	merged, changed = mergeKafkaSchemaFields(fields, inferred)
	if !changed {
		return fields
	}
	if err := m.svc.store.UpdateSchema(ctx, w.datasetID, shape, merged, "auto-schema"); err != nil {
		logging.WarnS("kafka auto schema save failed", "datasetId", w.datasetID, "err", err)
		return fields
	}
	logging.V(2).InfoS("kafka auto schema updated", "datasetId", w.datasetID, "fields", len(merged), "shape", shape)
	return merged
}

func mergeKafkaSchemaFields(existing, inferred []FieldSchema) ([]FieldSchema, bool) {
	out := append([]FieldSchema(nil), existing...)
	index := make(map[string]int, len(out))
	for i, f := range out {
		key := strings.TrimSpace(f.FieldKey)
		if key != "" {
			index[key] = i
		}
	}
	changed := false
	for _, f := range inferred {
		key := strings.TrimSpace(f.FieldKey)
		if key == "" {
			continue
		}
		if idx, ok := index[key]; ok {
			next := out[idx]
			if incomingType := strings.TrimSpace(f.ValueType); incomingType != "" &&
				next.ValueType != "" && next.ValueType != incomingType &&
				next.ValueType == "string" && incomingType != "string" {
				// Keep a stable string type when a field has already mixed value types.
				continue
			}
			if strings.TrimSpace(next.FieldName) == "" && strings.TrimSpace(f.FieldName) != "" {
				next.FieldName = f.FieldName
				out[idx] = next
				changed = true
			}
			continue
		}
		if strings.TrimSpace(f.FieldName) == "" {
			f.FieldName = key
		}
		if strings.TrimSpace(f.ValueType) == "" {
			f.ValueType = "string"
		}
		index[key] = len(out)
		out = append(out, f)
		changed = true
	}
	return out, changed
}

// kafkaSnapshotCache stores the latest merged transformed object per Kafka dataset query key.
var kafkaSnapshotCache = &kafkaSnapshotStore{items: make(map[string]any)}

type kafkaSnapshotStore struct {
	mu    sync.RWMutex
	items map[string]any
}

func kafkaSnapshotKey(datasourceID, topic, responsePath, transformScript string) string {
	return strings.ToLower(strings.TrimSpace(datasourceID)) + "|" + strings.TrimSpace(topic) + "|" +
		strings.TrimSpace(responsePath) + "|" + strings.TrimSpace(transformScript)
}

func (s *kafkaSnapshotStore) Merge(key string, data any) {
	if s == nil || strings.TrimSpace(key) == "" || data == nil {
		return
	}
	s.mu.Lock()
	defer s.mu.Unlock()
	incoming, ok := data.(map[string]any)
	if !ok {
		s.items[key] = data
		return
	}
	merged := make(map[string]any)
	if existing, ok := s.items[key].(map[string]any); ok {
		for k, v := range existing {
			merged[k] = v
		}
	}
	for k, v := range incoming {
		merged[k] = v
	}
	s.items[key] = merged
}

func (s *kafkaSnapshotStore) Get(key string) (any, bool) {
	if s == nil {
		return nil, false
	}
	s.mu.RLock()
	defer s.mu.RUnlock()
	v, ok := s.items[key]
	if !ok {
		return nil, false
	}
	if m, ok := v.(map[string]any); ok {
		cp := make(map[string]any, len(m))
		for k, val := range m {
			cp[k] = val
		}
		return cp, true
	}
	return v, true
}

func clearKafkaSnapshot(key string) {
	if kafkaSnapshotCache == nil || strings.TrimSpace(key) == "" {
		return
	}
	kafkaSnapshotCache.mu.Lock()
	delete(kafkaSnapshotCache.items, key)
	kafkaSnapshotCache.mu.Unlock()
}
