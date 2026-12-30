package dataset

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync/atomic"
	"testing"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
	"github.com/gorilla/websocket"

	"harns-platform/pkg/twin/datasource"
	"harns-platform/pkg/twin/iottoken"
)

type stubDatasourceProvider struct {
	items map[string]*datasource.Datasource
}

func (s *stubDatasourceProvider) GetByID(_ context.Context, id string) (*datasource.Datasource, error) {
	return s.items[id], nil
}

func (s *stubDatasourceProvider) RecordConnectResult(_ context.Context, _ string, _ bool, _ string) {}

func newMockHarnsIoTPlatform(t *testing.T) (*httptest.Server, *atomic.Int32) {
	t.Helper()
	var authCount atomic.Int32
	const clientSecret = "secret123"

	checkAuth := func(w http.ResponseWriter, r *http.Request) bool {
		raw := r.Header.Get(iottoken.HeaderName)
		if raw == "" {
			w.WriteHeader(http.StatusUnauthorized)
			_, _ = w.Write([]byte(`{"code":401,"message":"unauthorized"}`))
			return false
		}
		claims := &jwt.RegisteredClaims{}
		token, err := jwt.ParseWithClaims(raw, claims, func(token *jwt.Token) (any, error) {
			if token.Method.Alg() != jwt.SigningMethodHS256.Alg() {
				return nil, jwt.ErrSignatureInvalid
			}
			return iottoken.SigningKey(clientSecret), nil
		}, jwt.WithValidMethods([]string{jwt.SigningMethodHS256.Alg()}), jwt.WithAudience(iottoken.DefaultAudience), jwt.WithIssuer(iottoken.DefaultIssuer))
		if err != nil || token == nil || !token.Valid || claims.Subject != "client-1" {
			w.WriteHeader(http.StatusUnauthorized)
			_, _ = w.Write([]byte(`{"code":401,"message":"unauthorized"}`))
			return false
		}
		return true
	}

	mux := http.NewServeMux()
	mux.HandleFunc("/api/v1/health", func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{"code":200,"message":"success","data":{"status":"ok"}}`))
	})
	mux.HandleFunc("/api/v1/iot/openapi/me", func(w http.ResponseWriter, r *http.Request) {
		if !checkAuth(w, r) {
			return
		}
		authCount.Add(1)
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{"code":200,"message":"success","data":{"clientId":"client-1"}}`))
	})
	mux.HandleFunc("/api/v1/iot/thingModels", func(w http.ResponseWriter, r *http.Request) {
		if !checkAuth(w, r) {
			return
		}
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{
			"code": 200,
			"message": "success",
			"data": {
				"total": 1,
				"page": 1,
				"pageSize": 100,
				"list": [
					{"id": "tm-chiller", "thingModelKey": "centrifugal_chiller", "name": "离心式冷水机组", "description": "中央空调主机"}
				]
			}
		}`))
	})
	mux.HandleFunc("/api/v1/iot/thingModels/tm-chiller", func(w http.ResponseWriter, r *http.Request) {
		if !checkAuth(w, r) {
			return
		}
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{
			"code": 200,
			"message": "success",
			"data": {
				"id": "tm-chiller",
				"thingModelKey": "centrifugal_chiller",
				"name": "离心式冷水机组",
				"description": "中央空调主机",
				"properties": [
					{"identifier": "supplyTemp", "name": "供水温度", "rwFlag": "r", "dataType": {"type": "double", "unit": "℃"}},
					{"identifier": "powerSwitch", "name": "启停开关", "rwFlag": "rw", "dataType": {"type": "bool"}}
				],
				"features": [
					{"identifier": "ratedPower", "name": "额定功率", "dataType": {"type": "int", "unit": "kW"}}
				]
			}
		}`))
	})
	mux.HandleFunc("/api/v1/iot/things", func(w http.ResponseWriter, r *http.Request) {
		if !checkAuth(w, r) {
			return
		}
		kw := strings.ToLower(strings.TrimSpace(r.URL.Query().Get("keyword")))
		devices := []map[string]any{
			{"id": "th-01", "thingModelId": "tm-chiller", "deviceKey": "chiller_01", "deviceName": "1#冷水机组", "enable": 1, "onlineStatus": 1},
			{"id": "th-02", "thingModelId": "tm-chiller", "deviceKey": "chiller_02", "deviceName": "2#冷水机组", "enable": 1, "onlineStatus": 0},
		}
		filtered := make([]map[string]any, 0, len(devices))
		for _, d := range devices {
			if kw == "" || strings.Contains(strings.ToLower(d["deviceKey"].(string)), kw) || strings.Contains(strings.ToLower(d["deviceName"].(string)), kw) {
				filtered = append(filtered, d)
			}
		}
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(map[string]any{
			"code":    200,
			"message": "success",
			"data": map[string]any{
				"total":    len(filtered),
				"page":     1,
				"pageSize": 100,
				"list":     filtered,
			},
		})
	})
	mux.HandleFunc("/api/v1/iot/things/th-01/features", func(w http.ResponseWriter, r *http.Request) {
		if !checkAuth(w, r) {
			return
		}
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{"code":200,"message":"success","data":{"ratedPower":450}}`))
	})
	mux.HandleFunc("/api/v1/iot/things/th-01/shadow", func(w http.ResponseWriter, r *http.Request) {
		if !checkAuth(w, r) {
			return
		}
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{
			"code": 200,
			"message": "success",
			"data": {
				"thingId": "th-01",
				"version": 3,
				"timestamp": 1735200000000,
				"properties": {
					"total": 2,
					"page": 1,
					"pageSize": 100,
					"list": [
						{"identifier": "supplyTemp", "name": "供水温度", "rwFlag": "r", "value": 7.2},
						{"identifier": "powerSwitch", "name": "启停开关", "rwFlag": "rw", "value": true}
					]
				}
			}
		}`))
	})
	mux.HandleFunc("/api/v1/iot/things/th-02/features", func(w http.ResponseWriter, r *http.Request) {
		if !checkAuth(w, r) {
			return
		}
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{"code":200,"message":"success","data":{"ratedPower":500}}`))
	})
	mux.HandleFunc("/api/v1/iot/things/th-02/shadow", func(w http.ResponseWriter, r *http.Request) {
		if !checkAuth(w, r) {
			return
		}
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{
			"code": 200,
			"message": "success",
			"data": {
				"thingId": "th-02",
				"version": 1,
				"timestamp": 1735200005000,
				"properties": {
					"total": 2,
					"page": 1,
					"pageSize": 100,
					"list": [
						{"identifier": "supplyTemp", "name": "供水温度", "rwFlag": "r", "value": 12.5},
						{"identifier": "powerSwitch", "name": "启停开关", "rwFlag": "rw", "value": false}
					]
				}
			}
		}`))
	})

	return httptest.NewServer(mux), &authCount
}

func TestHarnsIoTEndToEndSyncDevicesExecuteAndStream(t *testing.T) {
	gin.SetMode(gin.TestMode)
	iotSrv, loginCount := newMockHarnsIoTPlatform(t)
	defer iotSrv.Close()

	cfgBytes, _ := json.Marshal(datasource.HarnsIoTConfig{
		ServerURL:       iotSrv.URL,
		ClientID:        "client-1",
		ClientSecret:    "secret123",
		AutoSyncDataset: true,
	})

	// 1. Datasource connection & auth test
	provider, ok := datasource.GetProvider(datasource.TypeHarnsIoT)
	if !ok {
		t.Fatal("HarnsIoTProvider not registered")
	}
	_, normalizedCfg, err := provider.ValidateAndNormalize("", cfgBytes)
	if err != nil {
		t.Fatalf("ValidateAndNormalize failed: %v", err)
	}
	testRes := provider.TestConnection(context.Background(), "", normalizedCfg)
	if !testRes.Connected {
		t.Fatalf("TestConnection expected connected=true, got false: %s", testRes.Message)
	}
	if loginCount.Load() != 1 {
		t.Fatalf("expected 1 auth call, got %d", loginCount.Load())
	}

	// 2. Sync ThingModels -> 1 ThingModel = 1 Dataset
	ds := &datasource.Datasource{
		ID:     "ds-hiot-1",
		Name:   "园区物联网平台",
		Type:   datasource.TypeHarnsIoT,
		Status: datasource.StatusEnabled,
		Config: normalizedCfg,
	}
	store := newMemDatasetStore()
	dsProvider := &stubDatasourceProvider{items: map[string]*datasource.Datasource{ds.ID: ds}}
	svc := NewService(store, dsProvider)

	syncRes, err := svc.SyncDatasourceDatasets(context.Background(), ds, "admin")
	if err != nil {
		t.Fatalf("SyncDatasourceDatasets failed: %v", err)
	}
	if syncRes.Created != 1 || syncRes.Synced != 1 {
		t.Fatalf("expected Created=1 Synced=1, got %+v", syncRes)
	}

	listRes, err := svc.List(context.Background(), ListQuery{DatasourceID: ds.ID})
	if err != nil || len(listRes.List) != 1 {
		t.Fatalf("expected 1 synced dataset, got err=%v len=%d", err, len(listRes.List))
	}
	synced := listRes.List[0]
	if synced.RefreshIntervalMs != DefaultDatasetRefreshIntervalMs {
		t.Fatalf("expected new dataset refresh interval %d, got %d", DefaultDatasetRefreshIntervalMs, synced.RefreshIntervalMs)
	}
	if synced.Name != "离心式冷水机组" || len(synced.FieldsSchema) != 3 {
		t.Fatalf("unexpected synced dataset: name=%q fields=%+v", synced.Name, synced.FieldsSchema)
	}
	if synced.FieldsSchema[0].FieldKey != "supplyTemp" || synced.FieldsSchema[0].Unit != "℃" {
		t.Fatalf("unexpected property field[0]: %+v", synced.FieldsSchema[0])
	}
	if !synced.FieldsSchema[1].Writable || synced.FieldsSchema[2].Writable {
		t.Fatalf("unexpected writable flags: prop1=%v feat2=%v", synced.FieldsSchema[1].Writable, synced.FieldsSchema[2].Writable)
	}

	synced.RefreshIntervalMs = 5000
	if err := store.Update(context.Background(), synced); err != nil {
		t.Fatalf("update manual interval failed: %v", err)
	}
	// Re-sync is idempotent (Updates existing dataset instead of duplicating) and preserves interval.
	syncRes2, err := svc.SyncDatasourceDatasets(context.Background(), ds, "admin")
	if err != nil || syncRes2.Updated != 1 || syncRes2.Created != 0 {
		t.Fatalf("expected idempotent update=1 created=0, got err=%v res=%+v", err, syncRes2)
	}
	afterSync, err := store.GetByID(context.Background(), synced.ID)
	if err != nil || afterSync.RefreshIntervalMs != 5000 {
		t.Fatalf("expected refresh interval preserved as 5000, got %+v (err=%v)", afterSync, err)
	}

	// 3. Live device list lookup under ThingModel
	devices, err := svc.ListDatasetDevices(context.Background(), synced.ID, "2#")
	if err != nil || len(devices) != 1 || devices[0].DeviceKey != "chiller_02" {
		t.Fatalf("unexpected filtered devices: err=%v devices=%+v", err, devices)
	}

	// 4. Execute single device & __all__ devices
	execSingle, err := svc.TestByID(context.Background(), synced.ID, TestByIDRequest{
		Params: map[string]string{"deviceKey": "chiller_02"},
	}, "admin")
	if err != nil || !execSingle.OK {
		t.Fatalf("TestByID single device failed: err=%v res=%+v", err, execSingle)
	}
	singleMap, ok := execSingle.Data.(map[string]any)
	if !ok || singleMap["supplyTemp"] != 12.5 || singleMap["ratedPower"] != float64(500) {
		t.Fatalf("unexpected single device shadow data: %+v", execSingle.Data)
	}

	execAll, err := svc.TestByID(context.Background(), synced.ID, TestByIDRequest{
		Params: map[string]string{"deviceKey": "__all__"},
	}, "admin")
	if err != nil || !execAll.OK || execAll.DataShape != DataShapeArray || execAll.RowCount != 2 {
		t.Fatalf("TestByID __all__ failed: err=%v res=%+v", err, execAll)
	}

	// 5. Full-duplex WS stream with multi-device subscription
	router := gin.New()
	v1 := router.Group("/api/v1/datasets")
	InstallHandler(v1, svc)
	v1.GET("/:id/stream", svc.StreamHandler)
	wsSrv := httptest.NewServer(router)
	defer wsSrv.Close()

	wsURL := "ws" + strings.TrimPrefix(wsSrv.URL, "http") + "/api/v1/datasets/" + synced.ID + "/stream?deviceKeys=chiller_01"
	conn, _, err := websocket.DefaultDialer.Dial(wsURL, nil)
	if err != nil {
		t.Fatalf("dial stream ws failed: %v", err)
	}
	defer func() { _ = conn.Close() }()

	_ = conn.SetReadDeadline(time.Now().Add(5 * time.Second))
	var firstFrame struct {
		Type string         `json:"type"`
		Data map[string]any `json:"data"`
	}
	if err := conn.ReadJSON(&firstFrame); err != nil {
		t.Fatalf("read initial stream frame failed: %v", err)
	}
	if firstFrame.Type != "data" {
		t.Fatalf("expected frame type=data, got %+v", firstFrame)
	}
	devMap, _ := firstFrame.Data["_devices"].(map[string]any)
	c1, _ := devMap["chiller_01"].(map[string]any)
	if c1 == nil || c1["supplyTemp"] != 7.2 {
		t.Fatalf("expected chiller_01 supplyTemp=7.2 in _devices, got %+v", firstFrame.Data)
	}

	// Dynamically subscribe to both chiller_01 and chiller_02 on the same WS connection!
	if err := conn.WriteJSON(map[string]any{
		"type":       "subscribe_devices",
		"deviceKeys": []string{"chiller_01", "chiller_02"},
	}); err != nil {
		t.Fatalf("send subscribe_devices failed: %v", err)
	}

	_ = conn.SetReadDeadline(time.Now().Add(5 * time.Second))
	var secondFrame struct {
		Type string         `json:"type"`
		Data map[string]any `json:"data"`
	}
	if err := conn.ReadJSON(&secondFrame); err != nil {
		t.Fatalf("read updated stream frame failed: %v", err)
	}
	devMap2, _ := secondFrame.Data["_devices"].(map[string]any)
	c2, _ := devMap2["chiller_02"].(map[string]any)
	if c2 == nil || c2["supplyTemp"] != 12.5 {
		t.Fatalf("expected chiller_02 supplyTemp=12.5 after subscribe_devices, got %+v", secondFrame.Data)
	}
}
