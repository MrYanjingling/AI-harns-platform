package dataset

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"sort"
	"strings"
	"sync"
	"time"

	"harns-platform/pkg/twin/datasource"
	"harns-platform/pkg/twin/logging"
)

var mqttAutoSyncWindow = 10 * time.Second

type mqttSchemaSyncTarget struct {
	dataset *Dataset
	config  MQTTQueryConfig
	fields  map[string]FieldSchema
	order   []string
	changed bool
}

type mqttSchemaTopicGroup struct {
	filter  string
	qos     int
	targets []*mqttSchemaSyncTarget
}

func mergeMQTTFieldValueType(existing, incoming string) string {
	existing = strings.TrimSpace(existing)
	incoming = strings.TrimSpace(incoming)
	if existing == "" {
		return incoming
	}
	if incoming == "" || existing == incoming {
		return existing
	}
	if existing == "string" || incoming == "string" {
		return "string"
	}
	return "string"
}

func newMQTTSchemaSyncTarget(d *Dataset, cfg MQTTQueryConfig) *mqttSchemaSyncTarget {
	t := &mqttSchemaSyncTarget{
		dataset: d,
		config:  cfg,
		fields:  make(map[string]FieldSchema, len(d.FieldsSchema)),
		order:   make([]string, 0, len(d.FieldsSchema)),
	}
	for _, f := range d.FieldsSchema {
		key := strings.TrimSpace(f.FieldKey)
		if key == "" {
			continue
		}
		if _, exists := t.fields[key]; exists {
			continue
		}
		t.fields[key] = f
		t.order = append(t.order, key)
	}
	return t
}

func (t *mqttSchemaSyncTarget) mergeInferred(inferred []FieldSchema) {
	for _, f := range inferred {
		key := strings.TrimSpace(f.FieldKey)
		if key == "" {
			continue
		}
		existing, exists := t.fields[key]
		if !exists {
			if strings.TrimSpace(f.FieldName) == "" {
				f.FieldName = key
			}
			if strings.TrimSpace(f.ValueType) == "" {
				f.ValueType = "string"
			}
			t.fields[key] = f
			t.order = append(t.order, key)
			t.changed = true
			continue
		}
		next := existing
		if incomingType := strings.TrimSpace(f.ValueType); incomingType != "" {
			next.ValueType = mergeMQTTFieldValueType(next.ValueType, incomingType)
		}
		if strings.TrimSpace(next.FieldName) == "" && strings.TrimSpace(f.FieldName) != "" {
			next.FieldName = f.FieldName
		}
		if strings.TrimSpace(next.Unit) == "" && strings.TrimSpace(f.Unit) != "" {
			next.Unit = f.Unit
		}
		if strings.TrimSpace(next.RawDataType) == "" && strings.TrimSpace(f.RawDataType) != "" {
			next.RawDataType = f.RawDataType
		}
		if strings.TrimSpace(next.AccessMode) == "" && strings.TrimSpace(f.AccessMode) != "" {
			next.AccessMode = f.AccessMode
		}
		if f.Writable && !next.Writable {
			next.Writable = true
		}
		if f.SampleValue != nil {
			next.SampleValue = f.SampleValue
		}
		if !fieldSchemasEqual([]FieldSchema{existing}, []FieldSchema{next}) {
			t.fields[key] = next
			t.changed = true
		}
	}
}

func (t *mqttSchemaSyncTarget) orderedFields() []FieldSchema {
	out := make([]FieldSchema, 0, len(t.order))
	for _, key := range t.order {
		if f, ok := t.fields[key]; ok {
			out = append(out, f)
		}
	}
	return out
}

func mqttMessageDedupKey(msg datasource.MQTTMessage) string {
	sum := sha256.Sum256(msg.Payload)
	return msg.Topic + "|" + hex.EncodeToString(sum[:])
}

func processMQTTSyncMessage(t *mqttSchemaSyncTarget, msg datasource.MQTTMessage) {
	data, err := decodeStreamPayload(msg.Payload, t.config.ResponsePath, t.config.TransformScript, map[string]any{
		"topic": msg.Topic,
		"value": string(msg.Payload),
	})
	if err != nil {
		logging.WarnS("mqtt auto schema parse failed", "datasetId", t.dataset.ID, "topic", msg.Topic, "err", err)
		return
	}
	_, fields, _ := InferSchema(data)
	if len(fields) == 0 {
		return
	}
	t.mergeInferred(fields)
}

// SyncMQTTDatasourceSchemas listens to MQTT topics of enabled collect datasets under the datasource
// for a 10-second window and merges newly inferred fields into fields_schema.
func (s *Service) SyncMQTTDatasourceSchemas(ctx context.Context, ds *datasource.Datasource, operator string) (datasource.SyncResult, error) {
	if ds == nil {
		return datasource.SyncResult{}, fmt.Errorf("数据源不能为空")
	}
	defer logging.Trace("dataset.SyncMQTTDatasourceSchemas", "datasourceId", ds.ID, "operator", operator)()
	items, _, err := s.store.List(ctx, ListQuery{
		DatasourceID:  ds.ID,
		Type:          datasource.TypeMQTT,
		Status:        "1",
		IncludeFields: true,
	})
	if err != nil {
		return datasource.SyncResult{}, err
	}

	groups := make(map[string]*mqttSchemaTopicGroup)
	targets := make([]*mqttSchemaSyncTarget, 0, len(items))
	for _, d := range items {
		if d.Purpose != PurposeCollect {
			continue
		}
		var cfg MQTTQueryConfig
		if err := json.Unmarshal(d.QueryConfig, &cfg); err != nil {
			logging.WarnS("mqtt auto schema config invalid", "datasetId", d.ID, "err", err)
			continue
		}
		topic := strings.TrimSpace(cfg.Topic)
		if topic == "" {
			continue
		}
		target := newMQTTSchemaSyncTarget(d, cfg)
		targets = append(targets, target)
		group := groups[topic]
		if group == nil {
			group = &mqttSchemaTopicGroup{filter: topic, qos: cfg.QoS}
			groups[topic] = group
		}
		if cfg.QoS > group.qos {
			group.qos = cfg.QoS
		}
		group.targets = append(group.targets, target)
	}
	res := datasource.SyncResult{Synced: len(targets)}
	if len(groups) == 0 {
		res.Message = "没有可自动同步的 MQTT 采集数据集"
		return res, nil
	}

	client, err := datasource.AcquireMQTTClient(ds)
	if err != nil {
		return res, fmt.Errorf("获取 MQTT 连接失败: %w", err)
	}
	windowCtx, cancel := context.WithTimeout(ctx, mqttAutoSyncWindow)
	defer cancel()

	var wg sync.WaitGroup
	for _, group := range groups {
		g := group
		wg.Add(1)
		go func() {
			defer wg.Done()
			sub, subErr := client.Subscribe(windowCtx, g.filter, g.qos)
			if subErr != nil {
				if windowCtx.Err() == nil {
					logging.WarnS("mqtt auto schema subscribe failed", "datasourceId", ds.ID, "topic", g.filter, "err", subErr)
				}
				return
			}
			defer sub.Close()
			seen := make(map[string]struct{})
			handle := func(msg datasource.MQTTMessage) {
				key := mqttMessageDedupKey(msg)
				if _, exists := seen[key]; exists {
					return
				}
				if len(seen) >= 4096 {
					return
				}
				seen[key] = struct{}{}
				for _, target := range g.targets {
					processMQTTSyncMessage(target, msg)
				}
			}
			if latest := sub.Latest(); latest != nil {
				handle(*latest)
			}
			for {
				select {
				case msg, ok := <-sub.C:
					if !ok {
						return
					}
					handle(msg)
				case <-windowCtx.Done():
					return
				}
			}
		}()
	}
	wg.Wait()

	updated := 0
	for _, target := range targets {
		if !target.changed {
			continue
		}
		if err := s.store.ReplaceFields(ctx, target.dataset.ID, target.orderedFields()); err != nil {
			logging.WarnS("mqtt auto schema save fields failed", "datasetId", target.dataset.ID, "err", err)
			continue
		}
		updated++
	}
	res.Updated = updated
	sort.Slice(targets, func(i, j int) bool { return targets[i].dataset.ID < targets[j].dataset.ID })
	res.Message = fmt.Sprintf("MQTT 字段同步完成，扫描 %d 个采集数据集，更新 %d 个", len(targets), updated)
	return res, nil
}
