package datasource

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"sync"
	"testing"
	"time"

	"harns-platform/pkg/twin/apis/response"
)

type memStore struct {
	mu           sync.Mutex
	items        map[string]*Datasource
	datasetCount map[string]int64
}

func newMemStore() *memStore {
	return &memStore{
		items:        make(map[string]*Datasource),
		datasetCount: make(map[string]int64),
	}
}

func (m *memStore) List(_ context.Context, q ListQuery) ([]*Datasource, int64, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	out := make([]*Datasource, 0, len(m.items))
	for _, v := range m.items {
		if q.Type != "" && v.Type != q.Type {
			continue
		}
		if q.Status != "" {
			if (q.Status == "1" && v.Status != StatusEnabled) || (q.Status == "0" && v.Status != StatusDisabled) {
				continue
			}
		}
		cp := *v
		out = append(out, &cp)
	}
	return out, int64(len(out)), nil
}

func (m *memStore) GetByID(_ context.Context, id string) (*Datasource, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	v, ok := m.items[id]
	if !ok {
		return nil, response.ErrNotFound("数据源不存在")
	}
	cp := *v
	return &cp, nil
}

func (m *memStore) Create(_ context.Context, ds *Datasource) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	cp := *ds
	cp.CreatedAt = time.Now()
	cp.UpdatedAt = cp.CreatedAt
	m.items[ds.ID] = &cp
	return nil
}

func (m *memStore) Update(_ context.Context, ds *Datasource) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	if _, ok := m.items[ds.ID]; !ok {
		return response.ErrNotFound("数据源不存在")
	}
	cp := *ds
	cp.UpdatedAt = time.Now()
	m.items[ds.ID] = &cp
	return nil
}

func (m *memStore) UpdateConfig(_ context.Context, id string, config json.RawMessage) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	v, ok := m.items[id]
	if !ok {
		return response.ErrNotFound("数据源不存在")
	}
	v.Config = append(json.RawMessage(nil), config...)
	v.UpdatedAt = time.Now()
	return nil
}

func (m *memStore) UpdateStatus(_ context.Context, id string, status int, updatedBy string) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	v, ok := m.items[id]
	if !ok {
		return response.ErrNotFound("数据源不存在")
	}
	v.Status = status
	v.UpdatedBy = updatedBy
	return nil
}

func (m *memStore) UpdateConnectStatus(_ context.Context, id string, connectStatus int, connectErr string, connectTime time.Time) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	v, ok := m.items[id]
	if !ok {
		return nil
	}
	v.LastConnectStatus = connectStatus
	v.LastConnectError = connectErr
	t := connectTime
	v.LastConnectTime = &t
	return nil
}

func (m *memStore) Delete(_ context.Context, id string) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	if _, ok := m.items[id]; !ok {
		return response.ErrNotFound("数据源不存在")
	}
	delete(m.items, id)
	return nil
}

func (m *memStore) CountDatasetsByDatasource(_ context.Context, datasourceID string) (int64, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	return m.datasetCount[datasourceID], nil
}

func (m *memStore) ListPollingTargets(_ context.Context) ([]*Datasource, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	out := make([]*Datasource, 0)
	for _, v := range m.items {
		if v.Status == StatusEnabled && (v.Type == TypeHTTP || v.Type == TypeDatabase || v.Type == TypeHarnsGateway || v.Type == TypeHarnsIoT) {
			cp := *v
			out = append(out, &cp)
		}
	}
	return out, nil
}

func TestServiceCreateValidatesConnectionAndMonitorPolls(t *testing.T) {
	healthy := true
	ts := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if !healthy {
			w.WriteHeader(http.StatusInternalServerError)
			return
		}
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write([]byte(`{"ok":true}`))
	}))
	defer ts.Close()

	store := newMemStore()
	svc := NewService(store)
	ctx := context.Background()

	// 1. Unreachable HTTP datasource must be rejected on create.
	_, err := svc.Create(ctx, CreateRequest{
		Name:   "不可达接口",
		Type:   TypeHTTP,
		Config: json.RawMessage(`{"baseUrl":"http://127.0.0.1:1"}`),
	}, "admin")
	if err == nil {
		t.Fatalf("expected create to fail for unreachable HTTP datasource")
	}

	// 2. Reachable HTTP datasource succeeds and records LastConnectStatus == OK.
	cfgBytes, _ := json.Marshal(HTTPConfig{BaseURL: ts.URL})
	created, err := svc.Create(ctx, CreateRequest{
		Name:   "测试HTTP服务",
		Type:   TypeHTTP,
		Config: cfgBytes,
	}, "admin")
	if err != nil {
		t.Fatalf("expected create to succeed, got: %v", err)
	}
	if created.LastConnectStatus != ConnectStatusOK || created.LastConnectTime == nil {
		t.Fatalf("expected LastConnectStatus=OK and LastConnectTime set, got status=%d time=%v", created.LastConnectStatus, created.LastConnectTime)
	}

	// 3. Updating datasource type must be rejected.
	newType := TypeDatabase
	if _, err := svc.Update(ctx, created.ID, UpdateRequest{Type: &newType}, "admin"); err == nil {
		t.Fatalf("expected update to fail when changing datasource type")
	}

	// 4. Delete blocked when dataset references this datasource.
	store.datasetCount[created.ID] = 2
	if err := svc.Delete(ctx, created.ID); err == nil {
		t.Fatalf("expected delete to fail while datasets reference datasource")
	}

	// 4. HealthMonitor detects server failure and updates status to ConnectStatusFailed.
	healthy = false
	monitor := NewHealthMonitor(store, time.Minute)
	monitor.CheckOnce(ctx)

	after, err := svc.GetByID(ctx, created.ID)
	if err != nil {
		t.Fatalf("get after monitor failed: %v", err)
	}
	if after.LastConnectStatus != ConnectStatusFailed {
		t.Fatalf("expected LastConnectStatus=Failed after server returned 500, got %d", after.LastConnectStatus)
	}
}

func TestHarnsGatewayHealthPollingAndAutoSync(t *testing.T) {
	healthy := true
	reportedGatewayID := "gw-1"
	ts := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path == "/api/v1/health" {
			if !healthy {
				w.WriteHeader(http.StatusServiceUnavailable)
				return
			}
			w.WriteHeader(http.StatusOK)
			_, _ = w.Write([]byte(`{"code":200,"data":{"status":"ok","gatewayId":"` + reportedGatewayID + `"}}`))
			return
		}
		if r.URL.Path == "/api/v1/gatewayMeta" {
			if r.Header.Get("X-Api-Token") == "" {
				w.WriteHeader(http.StatusUnauthorized)
				return
			}
			w.WriteHeader(http.StatusOK)
			_, _ = w.Write([]byte(`{"code":200,"data":{"id":"` + reportedGatewayID + `"}}`))
			return
		}
		w.WriteHeader(http.StatusNotFound)
	}))
	defer ts.Close()

	store := newMemStore()
	svc := NewService(store)
	syncCalls := 0
	svc.SetDatasetSyncer(func(_ context.Context, _ *Datasource, _ string) (SyncResult, error) {
		syncCalls++
		return SyncResult{Synced: 2, Created: 2, Updated: 0, Message: "ok"}, nil
	})

	ctx := context.Background()
	cfgBytes, _ := json.Marshal(HarnsGatewayConfig{
		ServerURL:       ts.URL,
		GatewayID:       "gw-1",
		Secret:          "gw-secret",
		HealthURL:       "/api/v1/health",
		AutoSyncDataset: true,
	})
	created, err := svc.Create(ctx, CreateRequest{
		Name:   "测试网关",
		Type:   TypeHarnsGateway,
		Config: cfgBytes,
	}, "admin")
	if err != nil {
		t.Fatalf("expected harnsGateway create to succeed, got: %v", err)
	}
	if created.LastConnectStatus != ConnectStatusOK {
		t.Fatalf("expected LastConnectStatus=OK, got %d", created.LastConnectStatus)
	}
	if syncCalls != 1 {
		t.Fatalf("expected auto-sync to be called once on create, got %d", syncCalls)
	}
	var createdCfg HarnsGatewayConfig
	if err := json.Unmarshal(created.Config, &createdCfg); err != nil || createdCfg.GatewayID != "gw-1" {
		t.Fatalf("expected gatewayId gw-1 persisted on create, got %q (err=%v)", createdCfg.GatewayID, err)
	}

	// HealthMonitor polls harnsGateway and updates gatewayId when the gateway changes.
	reportedGatewayID = "gw-2"
	monitor := NewHealthMonitor(store, time.Minute)
	monitor.CheckOnce(ctx)
	afterUpdate, err := svc.GetByID(ctx, created.ID)
	if err != nil {
		t.Fatalf("get after monitor failed: %v", err)
	}
	var updatedCfg HarnsGatewayConfig
	if err := json.Unmarshal(afterUpdate.Config, &updatedCfg); err != nil || updatedCfg.GatewayID != "gw-2" {
		t.Fatalf("expected gatewayId updated to gw-2 by monitor, got %q (err=%v)", updatedCfg.GatewayID, err)
	}

	// HealthMonitor polls harnsGateway and marks failed when healthUrl returns 503.
	healthy = false
	monitor.CheckOnce(ctx)

	after, err := svc.GetByID(ctx, created.ID)
	if err != nil {
		t.Fatalf("get after monitor failed: %v", err)
	}
	if after.LastConnectStatus != ConnectStatusFailed {
		t.Fatalf("expected LastConnectStatus=Failed after health check failed, got %d", after.LastConnectStatus)
	}
}
