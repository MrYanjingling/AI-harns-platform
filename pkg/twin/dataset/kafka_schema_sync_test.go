package dataset

import (
	"context"
	"encoding/json"
	"testing"

	"harns-platform/pkg/twin/datasource"
)

func TestMergeKafkaSchemaFieldsPreservesExistingMetadata(t *testing.T) {
	existing := []FieldSchema{{
		FieldKey:  "p1.d1.temperature",
		FieldName: "温度",
		ValueType: "number",
		Unit:      "°C",
	}}
	inferred := []FieldSchema{
		{FieldKey: "p1.d1.temperature", FieldName: "temperature", ValueType: "number"},
		{FieldKey: "p1.d2.humidity", FieldName: "humidity", ValueType: "number"},
		{FieldKey: "p1.d2.note", FieldName: "note", ValueType: "string"},
	}
	merged, changed := mergeKafkaSchemaFields(existing, inferred)
	if !changed || len(merged) != 3 {
		t.Fatalf("expected 3 merged fields, got %d changed=%v", len(merged), changed)
	}
	if merged[0].FieldName != "温度" || merged[0].Unit != "°C" {
		t.Fatalf("existing metadata was overwritten: %+v", merged[0])
	}
	if merged[1].FieldName != "humidity" || merged[2].FieldName != "note" {
		t.Fatalf("new fields missing: %+v", merged)
	}
}
func TestKafkaSnapshotCacheMergesAndKafkaExecutorReadsSnapshot(t *testing.T) {
	key := kafkaSnapshotKey("ds-snapshot", "telemetry.raw", "payload", "function(data){return data}")
	defer clearKafkaSnapshot(key)
	kafkaSnapshotCache.Merge(key, map[string]any{"p1.d1.temp": 21.5})
	kafkaSnapshotCache.Merge(key, map[string]any{"p2.d2.humidity": 60.0})
	got, ok := kafkaSnapshotCache.Get(key)
	if !ok {
		t.Fatalf("expected snapshot cache hit")
	}
	m := got.(map[string]any)
	if m["p1.d1.temp"] != 21.5 || m["p2.d2.humidity"] != 60.0 {
		t.Fatalf("unexpected merged snapshot: %+v", m)
	}

	ds := &datasource.Datasource{
		ID:     "ds-snapshot",
		Type:   datasource.TypeKafka,
		Config: json.RawMessage(`{"brokers":["127.0.0.1:1"]}`),
	}
	q := json.RawMessage(`{"topic":"telemetry.raw","responsePath":"payload","transformScript":"function(data){return data}"}`)
	data, msg, err := (&KafkaExecutor{}).Execute(context.Background(), ds, q, nil)
	if err != nil {
		t.Fatalf("execute from snapshot cache failed: %v", err)
	}
	gotMap := data.(map[string]any)
	if gotMap["p2.d2.humidity"] != 60.0 {
		t.Fatalf("unexpected executor snapshot data: %+v msg=%s", gotMap, msg)
	}
}
