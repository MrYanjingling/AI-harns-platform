package dataset

import (
	"context"
	"encoding/json"
	"testing"

	"harns-platform/pkg/twin/datasource"
)

func TestMQTTTransformScriptPipeline(t *testing.T) {
	ds := &datasource.Datasource{
		ID:     "ds-mqtt-transform",
		Type:   datasource.TypeMQTT,
		Status: datasource.StatusEnabled,
		Config: json.RawMessage(`{}`),
	}
	qCfg := json.RawMessage(`{
		"topic": "plant/property",
		"responsePath": "payload",
		"transformScript": "return data.map((item) => {\n  const p = item.property || {};\n  const row = { collectionId: item.collectionId, time: item.time };\n  if (p.temperature !== undefined) row.temperature = Number(p.temperature);\n  if (p.status !== undefined) row.status = String(p.status);\n  if (p.pressure !== undefined) row.pressure = Number(p.pressure);\n  if (p.running !== undefined) row.running = p.running === 'true';\n  return row;\n});",
		"samplePayload": {
			"type": "property",
			"payload": [
				{
					"collectionId": "collection-id-1",
					"time": 1773827321000,
					"property": { "temperature": "25.6", "status": "running" }
				},
				{
					"collectionId": "collection-id-2",
					"time": 1773827321000,
					"property": { "pressure": "0.85", "running": "true" }
				}
			]
		}
	}`)

	res := ExecuteDataset(context.Background(), ds, qCfg, nil)
	if !res.OK {
		t.Fatalf("expected transform pipeline to succeed, got: %s", res.Message)
	}
	if res.DataShape != DataShapeArray || res.RowCount != 2 {
		t.Fatalf("expected array with 2 rows, got shape=%s rows=%d", res.DataShape, res.RowCount)
	}
	fields := make(map[string]FieldSchema, len(res.Fields))
	for _, field := range res.Fields {
		fields[field.FieldKey] = field
	}
	for _, key := range []string{"collectionId", "time", "temperature", "status", "pressure", "running"} {
		if _, ok := fields[key]; !ok {
			t.Fatalf("expected merged field %q, got fields=%+v", key, res.Fields)
		}
	}
	if fields["temperature"].ValueType != "number" {
		t.Fatalf("expected temperature to be number, got %q", fields["temperature"].ValueType)
	}
	if fields["running"].ValueType != "boolean" {
		t.Fatalf("expected running to be boolean, got %q", fields["running"].ValueType)
	}
}

func TestDecodeStreamPayloadAppliesExtractionAndTransform(t *testing.T) {
	raw := []byte(`{"payload":[{"property":{"temperature":"25.6"}},{"property":{"pressure":"0.85"}}]}`)
	got, err := decodeStreamPayload(raw, "payload", "return data.map((item) => item.property);", map[string]any{})
	if err != nil {
		t.Fatalf("decode stream payload failed: %v", err)
	}
	shape, fields, rows := InferSchema(got)
	if shape != DataShapeArray || rows != 2 || len(fields) != 2 {
		t.Fatalf("unexpected transformed schema: shape=%s rows=%d fields=%+v", shape, rows, fields)
	}
}

func TestApplyTransformScriptAcceptsFunctionExpression(t *testing.T) {
	got, err := ApplyTransformScript(map[string]any{"value": 3}, "function(data) { return { doubled: data.value * 2 }; }")
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	obj, ok := got.(map[string]any)
	if !ok {
		t.Fatalf("expected object result, got %T", got)
	}
	if number, ok := obj["doubled"].(json.Number); !ok || number.String() != "6" {
		t.Fatalf("expected doubled=6, got %#v", obj["doubled"])
	}
}

func TestApplyTransformScriptSingleLineBodyWithArrowCallback(t *testing.T) {
	got, err := ApplyTransformScript([]any{map[string]any{"x": 2}}, "return data.map(item => ({ value: item.x }));")
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	rows, ok := got.([]any)
	if !ok || len(rows) != 1 {
		t.Fatalf("expected one row, got %#v", got)
	}
}

func TestInferSchemaMergesAllArrayFields(t *testing.T) {
	shape, fields, rows := InferSchema([]any{
		map[string]any{"a": 1, "b": "x"},
		map[string]any{"b": "y", "c": true},
	})
	if shape != DataShapeArray || rows != 2 {
		t.Fatalf("expected array with 2 rows, got shape=%s rows=%d", shape, rows)
	}
	if len(fields) != 3 {
		t.Fatalf("expected merged 3 fields, got %+v", fields)
	}
}

func TestMQTTControlTemplateParamsAndRendering(t *testing.T) {
	params, err := buildMQTTControlTemplateParams([]ControlActionItem{{Name: "value", Value: true}})
	if err != nil {
		t.Fatalf("unexpected params error: %v", err)
	}
	got := renderTemplate(`{"msg":"${{msg}}","value":"{{value}}"}`, params)
	want := `{"msg":"true","value":"true"}`
	if got != want {
		t.Fatalf("unexpected rendered payload: got %q want %q", got, want)
	}

	params2, err := buildMQTTControlTemplateParams([]ControlActionItem{{Name: "msg", Value: "on"}, {Name: "count", Value: 2}})
	if err != nil {
		t.Fatalf("unexpected params error: %v", err)
	}
	if params2["msg"] != "on" || params2["count"] != "2" {
		t.Fatalf("unexpected named params: %#v", params2)
	}
}
