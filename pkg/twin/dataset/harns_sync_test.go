package dataset

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"sync"
	"testing"
	"time"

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

func (m *memDatasetStore) Create(_ context.Context, ds *Dataset) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	cp := *ds
	cp.CreatedAt = time.Now()
	cp.UpdatedAt = cp.CreatedAt
	m.items[ds.ID] = &cp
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
	v.FieldsSchema = fields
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

	// First sync creates 2 datasets.
	res1, err := svc.SyncHarnsGatewayCollections(ctx, ds, "admin")
	if err != nil {
		t.Fatalf("first sync failed: %v", err)
	}
	if res1.Synced != 2 || res1.Created != 2 || res1.Updated != 0 {
		t.Fatalf("expected synced=2 created=2 updated=0, got %+v", res1)
	}

	// Second sync is idempotent and updates the 2 existing datasets.
	res2, err := svc.SyncHarnsGatewayCollections(ctx, ds, "admin")
	if err != nil {
		t.Fatalf("second sync failed: %v", err)
	}
	if res2.Synced != 2 || res2.Created != 0 || res2.Updated != 2 {
		t.Fatalf("expected synced=2 created=0 updated=2, got %+v", res2)
	}

	// Verify fieldsSchema and live execution on the first channel dataset.
	items, _, err := dsetStore.List(ctx, ListQuery{DatasourceID: ds.ID})
	if err != nil || len(items) != 2 {
		t.Fatalf("expected 2 datasets in store, got %d (err=%v)", len(items), err)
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
	if plcDS.RefreshIntervalMs != 2000 || len(plcDS.FieldsSchema) != 2 {
		t.Fatalf("unexpected dataset metadata: refresh=%d fields=%+v", plcDS.RefreshIntervalMs, plcDS.FieldsSchema)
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
