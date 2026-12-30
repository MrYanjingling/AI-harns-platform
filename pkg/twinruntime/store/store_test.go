package store_test

import (
	"bytes"
	"context"
	"database/sql"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/gin-gonic/gin"
	_ "modernc.org/sqlite"

	"harns-platform/pkg/twin/auth"
	"harns-platform/pkg/twin/bundle"
	"harns-platform/pkg/twinruntime/cache"
	"harns-platform/pkg/twinruntime/migrate"
	"harns-platform/pkg/twinruntime/store"
	"harns-platform/pkg/twinruntime/web"
)

func TestPhase2_SQLiteMigrationSeedAdminAuthAndReachableCache(t *testing.T) {
	gin.SetMode(gin.TestMode)
	ctx := context.Background()

	db, err := sql.Open("sqlite", ":memory:")
	if err != nil {
		t.Fatalf("open sqlite: %v", err)
	}
	defer func() { _ = db.Close() }()

	if err := migrate.Up(ctx, db, "sqlite"); err != nil {
		t.Fatalf("migrate.Up sqlite: %v", err)
	}

	// 1. Verify zero-Redis default admin (`admin / harns@iot`) login via runtime web server.
	srv, err := web.NewServer(gin.New(), web.Dependencies{
		Port:          "0",
		PublicURL:     "http://192.168.1.50:32410",
		StorageDriver: "sqlite",
		DB:            db,
		Security: auth.Config{
			TokenSecret:   "phase2-runtime-test-secret-32bytes!",
			ExpireMinutes: 60,
		},
	})
	if err != nil {
		t.Fatalf("web.NewServer: %v", err)
	}

	// Login with default seeded admin / harns@iot.
	loginBody := []byte(`{"username":"admin","password":"harns@iot"}`)
	loginReq := httptest.NewRequest(http.MethodPost, "/api/v1/auth/login", bytes.NewReader(loginBody))
	loginReq.Header.Set("Content-Type", "application/json")
	loginRec := httptest.NewRecorder()
	srv.Router.ServeHTTP(loginRec, loginReq)
	if loginRec.Code != http.StatusOK {
		t.Fatalf("default admin login failed: status=%d body=%s", loginRec.Code, loginRec.Body.String())
	}

	var loginEnv struct {
		Code int `json:"code"`
		Data struct {
			Token string `json:"token"`
		} `json:"data"`
	}
	if err := json.Unmarshal(loginRec.Body.Bytes(), &loginEnv); err != nil || loginEnv.Data.Token == "" {
		t.Fatalf("parse login token failed: %v body=%s", err, loginRec.Body.String())
	}

	// Authenticated system info check.
	infoReq := httptest.NewRequest(http.MethodGet, "/api/v1/system/info", nil)
	infoReq.Header.Set("Authorization", "Bearer "+loginEnv.Data.Token)
	infoRec := httptest.NewRecorder()
	srv.Router.ServeHTTP(infoRec, infoReq)
	if infoRec.Code != http.StatusOK {
		t.Fatalf("system/info expected 200, got %d", infoRec.Code)
	}

	// 2. Verify RuntimeStore + RuntimeCache transitive closure & policyVersion increment.
	st := srv.RuntimeStore()
	rc := cache.New(st)
	now := time.Now().UTC()

	// Scene A references popup C; C binds dataset dt_c and control target on dt_c.
	if err := st.UpsertSceneQ(ctx, st.DB(), &store.RuntimeScene{
		ID:                 "sc_a",
		Category:           "scada",
		Name:               "总览主屏",
		Mode:               "2d",
		SceneJSON:          json.RawMessage(`{"id":"sc_a"}`),
		ReferencedSceneIDs: []string{"sc_c"},
		AllowedDatasetIDs:  []string{"dt_a"},
		Status:             store.SceneStatusEnabled,
		SourceUpdatedAt:    now,
	}); err != nil {
		t.Fatalf("UpsertScene sc_a: %v", err)
	}
	if err := st.UpsertSceneQ(ctx, st.DB(), &store.RuntimeScene{
		ID:                "sc_c",
		Category:          "scada",
		Name:              "公共弹窗C",
		Mode:              "2d",
		SceneJSON:         json.RawMessage(`{"id":"sc_c"}`),
		AllowedDatasetIDs: []string{"dt_c"},
		AllowedControlTargets: []bundle.ControlTarget{
			{DatasetID: "dt_c", Transport: "harnsGateway", Variables: []string{"pump_switch"}},
		},
		Status:          store.SceneStatusEnabled,
		SourceUpdatedAt: now,
	}); err != nil {
		t.Fatalf("UpsertScene sc_c: %v", err)
	}

	link := &store.PublishLink{
		SceneID:      "sc_a",
		Name:         "中控室带反控链接",
		AuthMode:     store.AuthModeAccessToken,
		AllowControl: true,
		Enabled:      true,
	}
	if err := st.CreateLink(ctx, link); err != nil {
		t.Fatalf("CreateLink: %v", err)
	}
	if link.PublishCode == "" || link.AccessToken == "" || link.PolicyVersion != 1 {
		t.Fatalf("unexpected created link: %+v", link)
	}

	if err := rc.Reload(ctx); err != nil {
		t.Fatalf("rc.Reload: %v", err)
	}
	closureA := rc.GetClosure("sc_a")
	if closureA == nil || !closureA.AllowsDataset("dt_a") || !closureA.AllowsDataset("dt_c") {
		t.Fatalf("expected sc_a closure to dynamically include dt_a and dt_c, got %+v", closureA)
	}
	if !closureA.AllowsControl("dt_c", []string{"pump_switch"}, false) || closureA.AllowsControl("dt_c", []string{"illegal_var"}, false) {
		t.Fatalf("unexpected transitive control check on closureA")
	}

	// Resetting access token increments policy_version to 2.
	oldTok := link.AccessToken
	updatedLink, err := st.ResetLinkAccessToken(ctx, link.ID, "admin")
	if err != nil {
		t.Fatalf("ResetLinkAccessToken: %v", err)
	}
	if updatedLink.PolicyVersion != 2 || updatedLink.AccessToken == oldTok {
		t.Fatalf("expected policy_version=2 and rotated token, got %+v", updatedLink)
	}
}
