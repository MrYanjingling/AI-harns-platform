package dataset

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync"
	"sync/atomic"
	"testing"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/gorilla/websocket"

	"harns-platform/pkg/twin/apis/response"
	"harns-platform/pkg/twin/datasource"
)

type memDatasetStore struct {
	mu    sync.Mutex
	items map[string]*Dataset
}

func newMemDatasetStore() *memDatasetStore {
	return &memDatasetStore{items: make(map[string]*Dataset)}
}

func (m *memDatasetStore) List(_ context.Context, q ListQuery) ([]*Dataset, int64, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	out := make([]*Dataset, 0, len(m.items))
	for _, v := range m.items {
		if q.DatasourceID != "" && v.DatasourceID != q.DatasourceID {
			continue
		}
		if q.Type != "" && v.Type != q.Type {
			continue
		}
		cp := *v
		out = append(out, &cp)
	}
	return out, int64(len(out)), nil
}

func (m *memDatasetStore) GetByID(_ context.Context, id string) (*Dataset, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	v, ok := m.items[id]
	if !ok {
		return nil, response.ErrNotFound("数据集不存在")
	}
	cp := *v
	return &cp, nil
}

func (m *memDatasetStore) Exists(_ context.Context, id string) (bool, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	_, ok := m.items[id]
	return ok, nil
}

func (m *memDatasetStore) GetByCollectionRef(_ context.Context, datasourceID, collectionID string) (*Dataset, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	for _, v := range m.items {
		if v.DatasourceID != datasourceID {
			continue
		}
		var qc HarnsGatewayConfig
		if err := json.Unmarshal(v.QueryConfig, &qc); err != nil {
			continue
		}
		if qc.CollectionID == collectionID {
			cp := *v
			return &cp, nil
		}
	}
	return nil, nil
}

func (m *memDatasetStore) GetByThingModelRef(_ context.Context, datasourceID, thingModelID string) (*Dataset, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	for _, v := range m.items {
		if v.DatasourceID != datasourceID {
			continue
		}
		var qc HarnsIotConfig
		if err := json.Unmarshal(v.QueryConfig, &qc); err != nil {
			continue
		}
		if qc.ThingModelID == thingModelID {
			cp := *v
			return &cp, nil
		}
	}
	return nil, nil
}

func (m *memDatasetStore) Create(_ context.Context, ds *Dataset) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	cp := *ds
	cp.FieldsSchema = append([]FieldSchema(nil), ds.FieldsSchema...)
	cp.FieldCount = len(cp.FieldsSchema)
	cp.CreatedAt = time.Now()
	cp.UpdatedAt = cp.CreatedAt
	m.items[ds.ID] = &cp
	return nil
}

func (m *memDatasetStore) GetFields(_ context.Context, datasetID string) ([]FieldSchema, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	v, ok := m.items[datasetID]
	if !ok {
		return nil, response.ErrNotFound("数据集不存在")
	}
	return append([]FieldSchema(nil), v.FieldsSchema...), nil
}

func (m *memDatasetStore) ReplaceFields(_ context.Context, datasetID string, fields []FieldSchema) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	v, ok := m.items[datasetID]
	if !ok {
		return response.ErrNotFound("数据集不存在")
	}
	v.FieldsSchema = append([]FieldSchema(nil), fields...)
	v.FieldCount = len(fields)
	return nil
}

func (m *memDatasetStore) Update(_ context.Context, ds *Dataset) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	if _, ok := m.items[ds.ID]; !ok {
		return response.ErrNotFound("数据集不存在")
	}
	cp := *ds
	cp.UpdatedAt = time.Now()
	m.items[ds.ID] = &cp
	return nil
}

func (m *memDatasetStore) UpdateStatus(_ context.Context, id string, status int, updatedBy string) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	v, ok := m.items[id]
	if !ok {
		return response.ErrNotFound("数据集不存在")
	}
	v.Status = status
	v.UpdatedBy = updatedBy
	return nil
}

func (m *memDatasetStore) UpdateSchema(_ context.Context, id, dataShape string, fields []FieldSchema, updatedBy string) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	v, ok := m.items[id]
	if !ok {
		return response.ErrNotFound("数据集不存在")
	}
	v.DataShape = dataShape
	v.FieldsSchema = append([]FieldSchema(nil), fields...)
	v.FieldCount = len(fields)
	v.UpdatedBy = updatedBy
	return nil
}

func (m *memDatasetStore) Delete(_ context.Context, id string) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	delete(m.items, id)
	return nil
}

func (m *memDatasetStore) BatchDelete(_ context.Context, ids []string) (int64, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	var deleted int64
	for _, id := range ids {
		if _, ok := m.items[id]; ok {
			delete(m.items, id)
			deleted++
		}
	}
	return deleted, nil
}

type staticDSReader struct {
	ds *datasource.Datasource
}

func (r *staticDSReader) GetByID(_ context.Context, _ string) (*datasource.Datasource, error) {
	return r.ds, nil
}

func (r *staticDSReader) RecordConnectResult(_ context.Context, _ string, _ bool, _ string) {}

func TestSyncHarnsGatewayCollectionsAndExecute(t *testing.T) {
	ts := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		switch r.URL.Path {
		case "/api/v1/collections":
			_, _ = w.Write([]byte(`{
				"code": 200,
				"data": {
					"items": [
						{
							"id": "ch_plc_01",
							"name": "一号车间PLC",
							"driverType": "modbus",
							"driverModel": "ModbusTCP",
							"collectStatus": "running",
							"enable": true,
							"collectorCycleMs": 2000,
							"variableCount": 2
						},
						{
							"id": "ch_meter_02",
							"name": "二号电表",
							"driverType": "dlt645",
							"driverModel": "DLT645-2007",
							"collectStatus": "running",
							"enable": false,
							"collectorCycleMs": 5000,
							"variableCount": 1
						}
					],
					"total": 2,
					"page": 1,
					"pageSize": 200
				}
			}`))
		case "/api/v1/collections/ch_plc_01/variables":
			_, _ = w.Write([]byte(`{
				"code": 200,
				"data": {
					"items": [
						{"name": "temperature", "type": "float32", "dataType": "float", "address": "40001", "accessMode": "r", "value": 42.5},
						{"name": "running", "type": "bool", "dataType": "bool", "address": "00001", "accessMode": "rw", "value": true}
					],
					"total": 2,
					"page": 1,
					"pageSize": 200
				}
			}`))
		case "/api/v1/collections/ch_meter_02/variables":
			_, _ = w.Write([]byte(`{
				"code": 200,
				"data": {
					"items": [
						{"name": "powerKw", "type": "float64", "dataType": "double", "address": "02030000", "accessMode": "r", "value": 128.4}
					],
					"total": 1,
					"page": 1,
					"pageSize": 200
				}
			}`))
		default:
			w.WriteHeader(http.StatusNotFound)
		}
	}))
	defer ts.Close()

	cfgBytes, _ := json.Marshal(datasource.HarnsGatewayConfig{
		ServerURL:       ts.URL,
		GatewayID:       "gw-1",
		Secret:          "gw-secret",
		HealthURL:       "/api/v1/health",
		AutoSyncDataset: true,
	})
	ds := &datasource.Datasource{
		ID:     "01ARZ3NDEKTSV4RRFFQ69G5FAV",
		Name:   "测试网关",
		Type:   datasource.TypeHarnsGateway,
		Status: datasource.StatusEnabled,
		Config: cfgBytes,
	}

	dsetStore := newMemDatasetStore()
	svc := NewService(dsetStore, &staticDSReader{ds: ds})
	ctx := context.Background()

	// First sync creates 1 dataset; the disabled channel is skipped.
	res1, err := svc.SyncHarnsGatewayCollections(ctx, ds, "admin")
	if err != nil {
		t.Fatalf("first sync failed: %v", err)
	}
	if res1.Synced != 1 || res1.Created != 1 || res1.Updated != 0 {
		t.Fatalf("expected synced=1 created=1 updated=0, got %+v", res1)
	}
	firstItems, _, err := dsetStore.List(ctx, ListQuery{DatasourceID: ds.ID})
	if err != nil || len(firstItems) != 1 || firstItems[0].RefreshIntervalMs != DefaultDatasetRefreshIntervalMs {
		t.Fatalf("expected new dataset refresh interval %d, got %+v (err=%v)", DefaultDatasetRefreshIntervalMs, firstItems, err)
	}
	firstItems[0].RefreshIntervalMs = 5000
	if err := dsetStore.Update(ctx, firstItems[0]); err != nil {
		t.Fatalf("update manual interval failed: %v", err)
	}

	// Second sync is idempotent and preserves the user-managed refresh interval.
	res2, err := svc.SyncHarnsGatewayCollections(ctx, ds, "admin")
	if err != nil {
		t.Fatalf("second sync failed: %v", err)
	}
	if res2.Synced != 1 || res2.Created != 0 || res2.Updated != 1 {
		t.Fatalf("expected synced=1 created=0 updated=1, got %+v", res2)
	}

	// Verify fieldsSchema and live execution on the first channel dataset.
	items, _, err := dsetStore.List(ctx, ListQuery{DatasourceID: ds.ID})
	if err != nil || len(items) != 1 {
		t.Fatalf("expected 1 dataset in store, got %d (err=%v)", len(items), err)
	}
	var plcDS *Dataset
	for _, it := range items {
		if it.Name == "一号车间PLC" {
			plcDS = it
			break
		}
	}
	if plcDS == nil {
		t.Fatalf("expected dataset '一号车间PLC' to exist")
	}
	if plcDS.RefreshIntervalMs != 5000 || len(plcDS.FieldsSchema) != 2 {
		t.Fatalf("unexpected dataset metadata: refresh=%d fields=%+v", plcDS.RefreshIntervalMs, plcDS.FieldsSchema)
	}
	fieldMap := make(map[string]FieldSchema)
	for _, f := range plcDS.FieldsSchema {
		fieldMap[f.FieldKey] = f
	}
	if fieldMap["temperature"].Writable || fieldMap["temperature"].AccessMode != "r" {
		t.Fatalf("expected temperature to be read-only, got %+v", fieldMap["temperature"])
	}
	if !fieldMap["running"].Writable || fieldMap["running"].AccessMode != "rw" || fieldMap["running"].RawDataType != "bool" {
		t.Fatalf("expected running to be writable bool, got %+v", fieldMap["running"])
	}

	testRes, err := svc.TestByID(ctx, plcDS.ID, TestByIDRequest{}, "admin")
	if err != nil {
		t.Fatalf("TestByID failed: %v", err)
	}
	if !testRes.OK || testRes.DataShape != DataShapeObject {
		t.Fatalf("expected successful object result, got %+v", testRes)
	}
	m, ok := testRes.Data.(map[string]any)
	if !ok || m["temperature"] != 42.5 || m["running"] != true {
		t.Fatalf("unexpected live variable data: %#v", testRes.Data)
	}
}

func TestHarnsGatewayFullDuplexStreamAndReverseControl(t *testing.T) {
	gin.SetMode(gin.TestMode)

	var stateMu sync.Mutex
	fanRunning := true
	coilBit := 1
	targetFreq := 50.0

	gwServer := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		switch {
		case r.Method == http.MethodGet && r.URL.Path == "/api/v1/collections":
			_, _ = w.Write([]byte(`{
				"code": 200,
				"data": {
					"items": [
						{
							"id": "ch_fan_01",
							"name": "1号风机通道",
							"driverType": "s7",
							"driverModel": "S7-1500",
							"collectStatus": "running",
							"enable": true,
							"collectorCycleMs": 5000
						}
					],
					"total": 1
				}
			}`))
		case r.Method == http.MethodGet && r.URL.Path == "/api/v1/collections/ch_fan_01/variables":
			stateMu.Lock()
			curRun := fanRunning
			curBit := coilBit
			curFreq := targetFreq
			stateMu.Unlock()
			resp, _ := json.Marshal(map[string]any{
				"code": 200,
				"data": map[string]any{
					"items": []map[string]any{
						{"name": "a", "type": "bool", "dataType": "bool", "address": "DB1.DBX0.0", "accessMode": "rw", "value": curRun},
						{"name": "coilBit", "type": "bit", "dataType": "bit", "address": "DB1.DBX0.1", "accessMode": "w", "value": curBit},
						{"name": "freq", "type": "float32", "dataType": "float32", "address": "DB1.DBD2", "accessMode": "rw", "value": curFreq},
						{"name": "temp", "type": "float32", "dataType": "float32", "address": "DB1.DBD6", "accessMode": "r", "value": 36.8},
						{"name": "calcPower", "type": "float32", "dataType": "float32", "address": "", "accessMode": "rw", "isCalculated": true, "value": 12.4},
					},
					"total": 5,
				},
			})
			_, _ = w.Write(resp)
		case r.Method == http.MethodPut && r.URL.Path == "/api/v1/collections/ch_fan_01/action":
			var body gatewayActionRequestPayload
			if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
				w.WriteHeader(http.StatusBadRequest)
				_, _ = w.Write([]byte(`{"code":400,"message":"bad json"}`))
				return
			}
			stateMu.Lock()
			for _, act := range body.Actions {
				switch act.Name {
				case "a":
					if act.Value != "true" && act.Value != "false" {
						stateMu.Unlock()
						w.WriteHeader(http.StatusBadRequest)
						_, _ = w.Write([]byte(`{"code":10400,"message":"validation failed","errors":[{"field":"actions[0].value","message":"bool 值非法"}]}`))
						return
					}
					fanRunning = act.Value == "true"
				case "coilBit":
					if act.Value != "0" && act.Value != "1" {
						stateMu.Unlock()
						w.WriteHeader(http.StatusBadRequest)
						_, _ = w.Write([]byte(`{"code":10400,"message":"validation failed","errors":[{"field":"actions[0].value","message":"bit 值必须为 0 或 1"}]}`))
						return
					}
					if act.Value == "1" {
						coilBit = 1
					} else {
						coilBit = 0
					}
				case "freq":
					if act.Value == "0" {
						targetFreq = 0
					} else if act.Value == "45.5" {
						targetFreq = 45.5
					}
				default:
					stateMu.Unlock()
					w.WriteHeader(http.StatusBadRequest)
					_, _ = w.Write([]byte(`{"code":10400,"message":"变量不可写"}`))
					return
				}
			}
			stateMu.Unlock()
			_, _ = w.Write([]byte(`{"code":200,"message":"success","data":{"accepted":` + string(rune('0'+len(body.Actions))) + `}}`))
		default:
			w.WriteHeader(http.StatusNotFound)
		}
	}))
	defer gwServer.Close()

	cfgBytes, _ := json.Marshal(datasource.HarnsGatewayConfig{
		ServerURL:       gwServer.URL,
		GatewayID:       "gw-1",
		Secret:          "gw-secret",
		HealthURL:       "/api/v1/health",
		AutoSyncDataset: true,
	})
	ds := &datasource.Datasource{
		ID:     "01ARZ3NDEKTSV4RRFFQ69G5FB0",
		Name:   "风机网关",
		Type:   datasource.TypeHarnsGateway,
		Status: datasource.StatusEnabled,
		Config: cfgBytes,
	}

	dsetStore := newMemDatasetStore()
	svc := NewService(dsetStore, &staticDSReader{ds: ds})
	ctx := context.Background()

	if _, err := svc.SyncHarnsGatewayCollections(ctx, ds, "admin"); err != nil {
		t.Fatalf("sync collections failed: %v", err)
	}
	list, _, _ := dsetStore.List(ctx, ListQuery{DatasourceID: ds.ID})
	if len(list) != 1 {
		t.Fatalf("expected 1 synced dataset, got %d", len(list))
	}
	fanDS := list[0]

	// Verify writable flags (including calculated point blocked even when accessMode=="rw").
	writableMap := make(map[string]bool)
	for _, f := range fanDS.FieldsSchema {
		writableMap[f.FieldKey] = f.Writable
	}
	if !writableMap["a"] || !writableMap["coilBit"] || !writableMap["freq"] {
		t.Fatalf("expected a, coilBit, freq to be writable: %+v", writableMap)
	}
	if writableMap["temp"] || writableMap["calcPower"] {
		t.Fatalf("expected temp and calcPower to NOT be writable: %+v", writableMap)
	}

	// Spin up Twin HTTP + WS server for /api/v1/datasets/:id/stream.
	router := gin.New()
	g := router.Group("/api/v1/datasets")
	InstallHandler(g, svc)
	g.GET("/:id/stream", svc.StreamHandler)
	twinServer := httptest.NewServer(router)
	defer twinServer.Close()

	wsURL := "ws" + strings.TrimPrefix(twinServer.URL, "http") + "/api/v1/datasets/" + fanDS.ID + "/stream"
	wsConn, _, err := websocket.DefaultDialer.Dial(wsURL, nil)
	if err != nil {
		t.Fatalf("dial dataset stream ws failed: %v", err)
	}
	defer func() { _ = wsConn.Close() }()

	readNextFrame := func() datasetStreamMessage {
		_ = wsConn.SetReadDeadline(time.Now().Add(3 * time.Second))
		var msg datasetStreamMessage
		if rErr := wsConn.ReadJSON(&msg); rErr != nil {
			t.Fatalf("read ws frame failed: %v", rErr)
		}
		return msg
	}

	// 1. Initial upstream push arrives immediately with a == true.
	initial := readNextFrame()
	if initial.Type != "data" {
		t.Fatalf("expected initial frame type 'data', got %+v", initial)
	}
	initRow, _ := initial.Data.(map[string]any)
	if initRow["a"] != true {
		t.Fatalf("expected initial a == true, got %+v", initRow)
	}

	// 2. Send downstream reverse control over the SAME WebSocket: turn fan off (a=false, coilBit=false, freq=45.5).
	err = wsConn.WriteJSON(map[string]any{
		"type":      "control",
		"requestId": "req-off-1",
		"actions": []map[string]any{
			{"name": "a", "value": false},
			{"name": "coilBit", "value": false},
			{"name": "freq", "value": 45.5},
		},
	})
	if err != nil {
		t.Fatalf("send control frame failed: %v", err)
	}

	// Expect both control_ack (ok=true) AND immediate upstream data push (a=false) without waiting 5000ms refreshInterval!
	var gotAck, gotUpdatedData bool
	for i := 0; i < 2; i++ {
		frame := readNextFrame()
		switch frame.Type {
		case "control_ack":
			if frame.RequestID != "req-off-1" || frame.OK == nil || !*frame.OK || frame.Accepted != 3 {
				t.Fatalf("unexpected control_ack: %+v", frame)
			}
			gotAck = true
		case "data":
			row, _ := frame.Data.(map[string]any)
			if row["a"] == false && row["coilBit"] == float64(0) && row["freq"] == 45.5 {
				gotUpdatedData = true
			}
		}
	}
	if !gotAck || !gotUpdatedData {
		t.Fatalf("expected both control_ack and immediate updated data push, gotAck=%v gotUpdatedData=%v", gotAck, gotUpdatedData)
	}

	// 3. Attempting to control read-only variable "temp" returns control_ack with ok=false.
	err = wsConn.WriteJSON(map[string]any{
		"type":      "control",
		"requestId": "req-ro-2",
		"actions": []map[string]any{
			{"name": "temp", "value": 20},
		},
	})
	if err != nil {
		t.Fatalf("send read-only control frame failed: %v", err)
	}
	roAck := readNextFrame()
	if roAck.Type != "control_ack" || roAck.RequestID != "req-ro-2" || roAck.OK == nil || *roAck.OK {
		t.Fatalf("expected failed control_ack for read-only point, got %+v", roAck)
	}
	if !strings.Contains(roAck.Message, "只读") {
		t.Fatalf("expected read-only error message, got %q", roAck.Message)
	}
}

func TestSyncHarnsGatewayCollectionsSkipsChannelWhenVariableFetchFails(t *testing.T) {
	failVariables := false
	ts := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		switch r.URL.Path {
		case "/api/v1/collections":
			_, _ = w.Write([]byte(`{
				"code": 200,
				"data": {
					"items": [{
						"id": "ch_skip",
						"name": "改过名字的通道",
						"driverType": "modbus",
						"driverModel": "ModbusTCP",
						"enable": true,
						"collectorCycleMs": 5000
					}],
					"total": 1,
					"page": 1,
					"pageSize": 200
				}
			}`))
		case "/api/v1/collections/ch_skip/variables":
			if failVariables {
				w.WriteHeader(http.StatusInternalServerError)
				_, _ = w.Write([]byte(`{"code":500,"message":"boom"}`))
				return
			}
			_, _ = w.Write([]byte(`{
				"code": 200,
				"data": {
					"items": [
						{"name": "temperature", "dataType": "float", "accessMode": "r", "value": 42.5},
						{"name": "running", "dataType": "bool", "accessMode": "rw", "value": true}
					],
					"total": 2,
					"page": 1,
					"pageSize": 200
				}
			}`))
		default:
			w.WriteHeader(http.StatusNotFound)
		}
	}))
	defer ts.Close()

	cfgBytes, _ := json.Marshal(datasource.HarnsGatewayConfig{ServerURL: ts.URL, GatewayID: "gw-1", Secret: "gw-secret", AutoSyncDataset: true})
	ds := &datasource.Datasource{
		ID:     "01ARZ3NDEKTSV4RRFFQ69G5FAW",
		Name:   "测试网关",
		Type:   datasource.TypeHarnsGateway,
		Status: datasource.StatusEnabled,
		Config: cfgBytes,
	}
	store := newMemDatasetStore()
	svc := NewService(store, &staticDSReader{ds: ds})
	ctx := context.Background()

	if _, err := svc.SyncHarnsGatewayCollections(ctx, ds, "admin"); err != nil {
		t.Fatalf("initial sync failed: %v", err)
	}
	items, _, err := store.List(ctx, ListQuery{DatasourceID: ds.ID})
	if err != nil || len(items) != 1 {
		t.Fatalf("expected one dataset, got %d (err=%v)", len(items), err)
	}
	before := items[0]

	failVariables = true
	res, err := svc.SyncHarnsGatewayCollections(ctx, ds, "admin")
	if err != nil {
		t.Fatalf("second sync should not fail whole run: %v", err)
	}
	if res.Updated != 0 || res.Created != 0 || res.Synced != 0 {
		t.Fatalf("expected failed channel to be skipped, got %+v", res)
	}
	after, err := store.GetByID(ctx, before.ID)
	if err != nil {
		t.Fatalf("get dataset failed: %v", err)
	}
	if len(after.FieldsSchema) != 2 || after.Name != before.Name || after.RefreshIntervalMs != before.RefreshIntervalMs {
		t.Fatalf("expected existing dataset to remain unchanged, before=%+v after=%+v", before, after)
	}
}

func TestHarnsGatewayGetRetriesOnAuthFailure(t *testing.T) {
	var attempts atomic.Int32
	ts := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		attempt := attempts.Add(1)
		if r.Header.Get("X-Api-Token") == "" {
			w.WriteHeader(http.StatusUnauthorized)
			return
		}
		if attempt == 1 {
			w.WriteHeader(http.StatusUnauthorized)
			return
		}
		_, _ = w.Write([]byte(`{"code":200,"data":{"ok":true}}`))
	}))
	defer ts.Close()

	cfg := datasource.HarnsGatewayConfig{ServerURL: ts.URL, GatewayID: "gw-1", Secret: "gw-secret"}
	token, err := harnsGatewayToken(context.Background(), cfg)
	if err != nil {
		t.Fatalf("sign token failed: %v", err)
	}
	data, err := doGatewayGet(context.Background(), cfg, ts.URL+"/api/v1/collections", token)
	if err != nil {
		t.Fatalf("expected retry to succeed, got: %v", err)
	}
	if attempts.Load() != 2 {
		t.Fatalf("expected 2 attempts, got %d", attempts.Load())
	}
	if string(data) != `{"ok":true}` {
		t.Fatalf("unexpected data: %s", string(data))
	}
}
