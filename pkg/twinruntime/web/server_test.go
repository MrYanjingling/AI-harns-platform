package web

import (
	"bytes"
	"context"
	"crypto/sha256"
	"database/sql"
	"encoding/hex"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"testing"
	"time"

	"github.com/gin-gonic/gin"
	_ "modernc.org/sqlite"

	"harns-platform/pkg/twin/auth"
	"harns-platform/pkg/twin/bundle"
	"harns-platform/pkg/twin/dataset"
	"harns-platform/pkg/twin/datasource"
	"harns-platform/pkg/twin/rttoken"
	"harns-platform/pkg/twinruntime/guard"
	"harns-platform/pkg/twinruntime/migrate"
)

func setupTestServer(t *testing.T) (*Server, *httptest.Server) {
	t.Helper()
	gin.SetMode(gin.TestMode)

	upstream := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		switch r.URL.Path {
		case "/telemetry":
			_, _ = w.Write([]byte(`{"temperature": 24.5, "online": true}`))
		case "/control":
			_, _ = w.Write([]byte(`{"accepted": 1}`))
		default:
			w.WriteHeader(http.StatusNotFound)
		}
	}))
	t.Cleanup(upstream.Close)

	tmpDir := t.TempDir()
	db, err := sql.Open("sqlite", filepath.Join(tmpDir, "runtime.db"))
	if err != nil {
		t.Fatalf("open sqlite: %v", err)
	}
	t.Cleanup(func() { _ = db.Close() })
	if err := migrate.Up(context.Background(), db, migrate.DialectSQLite); err != nil {
		t.Fatalf("migrate: %v", err)
	}

	srv, err := NewServer(gin.New(), Dependencies{
		Port:          "0",
		PublicURL:     "https://twin.example.com",
		FileDir:       filepath.Join(tmpDir, "files"),
		StorageDriver: migrate.DialectSQLite,
		DB:            db,
		Security: auth.Config{
			TokenSecret:   "0123456789abcdef0123456789abcdef",
			ExpireMinutes: 60,
		},
	})
	if err != nil {
		t.Fatalf("NewServer: %v", err)
	}
	return srv, upstream
}

func doJSON(t *testing.T, router http.Handler, method, path string, body any, headers map[string]string) *httptest.ResponseRecorder {
	t.Helper()
	var buf bytes.Buffer
	if body != nil {
		if raw, ok := body.([]byte); ok {
			buf.Write(raw)
		} else if err := json.NewEncoder(&buf).Encode(body); err != nil {
			t.Fatalf("encode body: %v", err)
		}
	}
	req := httptest.NewRequest(method, path, &buf)
	if _, isBytes := body.([]byte); !isBytes && body != nil {
		req.Header.Set("Content-Type", "application/json")
	}
	for k, v := range headers {
		req.Header.Set(k, v)
	}
	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)
	return w
}

func TestEndToEndAdminAndPublicRuntimeGateway(t *testing.T) {
	srv, upstream := setupTestServer(t)

	// 1. Seeded admin login (`admin / harns@iot`).
	loginRec := doJSON(t, srv.Router, http.MethodPost, "/api/v1/auth/login", map[string]string{
		"username": "admin",
		"password": "harns@iot",
	}, nil)
	if loginRec.Code != http.StatusOK {
		t.Fatalf("admin login failed (%d): %s", loginRec.Code, loginRec.Body.String())
	}
	var loginEnv struct {
		Data struct {
			Token string `json:"token"`
		} `json:"data"`
	}
	_ = json.Unmarshal(loginRec.Body.Bytes(), &loginEnv)
	adminHeaders := map[string]string{"Authorization": "Bearer " + loginEnv.Data.Token}

	// 2. Build a `.twinpkg` containing entry `sc-a`, reachable `sc-b`, and an isolated `sc-other` imported separately.
	imgBytes := []byte("fake-png-bytes")
	imgSum := sha256.Sum256(imgBytes)
	imgKey := hex.EncodeToString(imgSum[:]) + ".png"
	now := time.Now().UTC()

	pkgMain, err := bundle.MarshalZip(&bundle.BuiltBundle{
		Manifest: bundle.Manifest{
			FormatVersion:       bundle.FormatVersion,
			PackageID:           "pkg-e2e-1",
			BuiltAt:             now,
			BuiltBy:             "studio",
			ReleaseVersion:      "v1.0.0",
			CredentialsIncluded: true,
			EntrySceneID:        "sc-a",
			Scenes: []bundle.ManifestSceneEntry{
				{ID: "sc-a", Name: "主控大屏", Category: "scene2d", Mode: "2d", UpdatedAt: now, ArchivePath: "scenes/sc-a.json"},
				{ID: "sc-b", Name: "子机弹窗", Category: "scene2d", Mode: "2d", UpdatedAt: now, ArchivePath: "scenes/sc-b.json"},
			},
			DatasourceIDs: []string{"ds-http"},
			DatasetIDs:    []string{"dt-read", "dt-ctrl"},
			FileMappings: []bundle.FileMapping{
				{OriginalURL: "/api/v1/files/img/bg.png", ArchivePath: "files/" + imgKey, FileKey: imgKey, SHA256: hex.EncodeToString(imgSum[:]), Ext: ".png", Size: int64(len(imgBytes))},
			},
		},
		Scenes: []*bundle.BundleSceneUnit{
			{
				ID:                 "sc-a",
				Name:               "主控大屏",
				Category:           "scene2d",
				Mode:               "2d",
				UpdatedAt:          now,
				Scene:              json.RawMessage(`{"id":"sc-a","nodes":[]}`),
				ReferencedSceneIDs: []string{"sc-b"},
				AllowedDatasetIDs:  []string{"dt-read", "dt-ctrl"},
				AllowedControlTargets: []bundle.ControlTarget{
					{DatasetID: "dt-ctrl", Transport: "http", AllowAllVariables: true},
				},
				FileKeys: []string{imgKey},
			},
			{
				ID:                "sc-b",
				Name:              "子机弹窗",
				Category:          "scene2d",
				Mode:              "2d",
				UpdatedAt:         now,
				Scene:             json.RawMessage(`{"id":"sc-b","nodes":[]}`),
				AllowedDatasetIDs: []string{"dt-read"},
			},
		},
		Datasources: []*datasource.Datasource{
			{
				ID:        "ds-http",
				Name:      "现场HTTP服务",
				Type:      "http",
				Status:    1,
				Config:    json.RawMessage(`{"baseUrl":"` + upstream.URL + `","timeoutMs":3000}`),
				UpdatedAt: now,
			},
		},
		Datasets: []*dataset.Dataset{
			{
				ID:           "dt-read",
				DatasourceID: "ds-http",
				Name:         "遥测读取",
				Type:         "http",
				DataShape:    "object",
				Status:       1,
				QueryConfig:  json.RawMessage(`{"method":"GET","path":"/telemetry"}`),
				UpdatedAt:    now,
			},
			{
				ID:           "dt-ctrl",
				DatasourceID: "ds-http",
				Name:         "HTTP反控指令",
				Type:         "http",
				DataShape:    "object",
				Status:       1,
				QueryConfig:  json.RawMessage(`{"method":"POST","path":"/control"}`),
				UpdatedAt:    now,
			},
		},
		Files: map[string][]byte{imgKey: imgBytes},
	})
	if err != nil {
		t.Fatalf("MarshalZip pkgMain: %v", err)
	}

	// Import via Studio X-Api-Token!
	meta := srv.RuntimeMeta()
	if meta == nil {
		t.Fatal("expected runtime meta to be initialized")
	}
	apiToken, err := rttoken.Sign(meta.ID, meta.Secret)
	if err != nil {
		t.Fatalf("sign api token: %v", err)
	}
	impRec := doJSON(t, srv.Router, http.MethodPost, "/api/v1/bundles/import", pkgMain, map[string]string{
		"X-Api-Token":  apiToken,
		"Content-Type": "application/octet-stream",
	})
	if impRec.Code != http.StatusOK {
		t.Fatalf("import failed (%d): %s", impRec.Code, impRec.Body.String())
	}

	// Also import an unrelated scene `sc-isolated` to verify reachability isolation!
	pkgIso, _ := bundle.MarshalZip(&bundle.BuiltBundle{
		Manifest: bundle.Manifest{
			FormatVersion:  bundle.FormatVersion,
			PackageID:      "pkg-iso",
			BuiltAt:        now,
			BuiltBy:        "studio",
			ReleaseVersion: "v1.0.0",
			EntrySceneID:   "sc-isolated",
			Scenes:         []bundle.ManifestSceneEntry{{ID: "sc-isolated", Name: "机密车间", Category: "scene2d", Mode: "2d", UpdatedAt: now, ArchivePath: "scenes/sc-isolated.json"}},
		},
		Scenes: []*bundle.BundleSceneUnit{
			{ID: "sc-isolated", Name: "机密车间", Category: "scene2d", Mode: "2d", UpdatedAt: now, Scene: json.RawMessage(`{"id":"sc-isolated"}`)},
		},
	})
	doJSON(t, srv.Router, http.MethodPost, "/api/v1/bundles/import", pkgIso, adminHeaders)

	// Imported/published scenes must start offline.
	if sc := srv.RuntimeCache().GetScene("sc-a"); sc == nil || sc.Status != 0 {
		t.Fatalf("expected imported scene sc-a to be offline by default, got %+v", sc)
	}

	// 3. Manually create a read-only accessToken link (`allowControl = false`) on `sc-a`.
	linkRec := doJSON(t, srv.Router, http.MethodPost, "/api/v1/scenes/sc-a/links", map[string]any{
		"name":         "外部嵌入只读链接",
		"authMode":     "accessToken",
		"allowControl": false,
	}, adminHeaders)
	if linkRec.Code != http.StatusOK {
		t.Fatalf("create link failed (%d): %s", linkRec.Code, linkRec.Body.String())
	}
	var linkEnv struct {
		Data struct {
			ID          string `json:"id"`
			PublishCode string `json:"publishCode"`
			AccessToken string `json:"accessToken"`
		} `json:"data"`
	}
	_ = json.Unmarshal(linkRec.Body.Bytes(), &linkEnv)
	if linkEnv.Data.PublishCode == "" || linkEnv.Data.AccessToken == "" {
		t.Fatalf("expected publishCode & accessToken generated, got %+v", linkEnv.Data)
	}

	// Bring sc-a online via admin API, and sc-b online for cross-scene navigation tests.
	onlineRec := doJSON(t, srv.Router, http.MethodPatch, "/api/v1/scenes/sc-a/status", map[string]any{"status": 1}, adminHeaders)
	if onlineRec.Code != http.StatusOK {
		t.Fatalf("online sc-a failed (%d): %s", onlineRec.Code, onlineRec.Body.String())
	}
	if err := srv.RuntimeStore().UpdateSceneStatus(context.Background(), "sc-b", 1); err != nil {
		t.Fatalf("online sc-b: %v", err)
	}
	if err := srv.RuntimeCache().Reload(context.Background()); err != nil {
		t.Fatalf("reload cache after online: %v", err)
	}

	// 4. Bootstrap WITHOUT accessToken -> MUST return 403 Forbidden (so visitor sees Access Denied page).
	badBoot := doJSON(t, srv.Router, http.MethodPost, "/api/runtime/v1/bootstrap", map[string]string{
		"publishCode": linkEnv.Data.PublishCode,
	}, nil)
	if badBoot.Code != http.StatusForbidden {
		t.Fatalf("expected 403 on missing accessToken, got %d", badBoot.Code)
	}

	// Bootstrap WITH valid accessToken -> 200 OK + runtimeToken!
	goodBoot := doJSON(t, srv.Router, http.MethodPost, "/api/runtime/v1/bootstrap", map[string]string{
		"publishCode": linkEnv.Data.PublishCode,
		"accessToken": linkEnv.Data.AccessToken,
	}, nil)
	if goodBoot.Code != http.StatusOK {
		t.Fatalf("bootstrap failed (%d): %s", goodBoot.Code, goodBoot.Body.String())
	}
	var bootEnv struct {
		Data struct {
			RuntimeToken string `json:"runtimeToken"`
			AllowControl bool   `json:"allowControl"`
		} `json:"data"`
	}
	_ = json.Unmarshal(goodBoot.Body.Bytes(), &bootEnv)
	rtHeaders := map[string]string{guard.RuntimeTokenHeader: bootEnv.Data.RuntimeToken}

	// 5. Fetch entry bundle + verify ETag 304 caching.
	bundleRec := doJSON(t, srv.Router, http.MethodGet, "/api/runtime/v1/bundle", nil, rtHeaders)
	if bundleRec.Code != http.StatusOK {
		t.Fatalf("get bundle failed (%d): %s", bundleRec.Code, bundleRec.Body.String())
	}
	etag := bundleRec.Header().Get("ETag")
	if etag == "" {
		t.Fatalf("expected ETag header on /api/runtime/v1/bundle")
	}
	notModRec := doJSON(t, srv.Router, http.MethodGet, "/api/runtime/v1/bundle", nil, map[string]string{
		guard.RuntimeTokenHeader: bootEnv.Data.RuntimeToken,
		"If-None-Match":          etag,
	})
	if notModRec.Code != http.StatusNotModified {
		t.Fatalf("expected 304 Not Modified, got %d", notModRec.Code)
	}

	// 6. Cross-scene navigation: reachable `sc-b` succeeds (200), isolated `sc-isolated` is blocked (403)!
	subRec := doJSON(t, srv.Router, http.MethodGet, "/api/runtime/v1/scenes/sc-b", nil, rtHeaders)
	if subRec.Code != http.StatusOK {
		t.Fatalf("expected reachable sc-b 200, got %d: %s", subRec.Code, subRec.Body.String())
	}
	isoRec := doJSON(t, srv.Router, http.MethodGet, "/api/runtime/v1/scenes/sc-isolated", nil, rtHeaders)
	if isoRec.Code != http.StatusForbidden {
		t.Fatalf("expected unreachable sc-isolated 403, got %d", isoRec.Code)
	}

	// 7. Dataset meta does not leak queryConfig; read dataset executes (200); HTTP control dataset is blocked (403) because allowControl=false!
	metaRec := doJSON(t, srv.Router, http.MethodGet, "/api/runtime/v1/datasets/dt-read/meta", nil, rtHeaders)
	if metaRec.Code != http.StatusOK || bytes.Contains(metaRec.Body.Bytes(), []byte("queryConfig")) {
		t.Fatalf("unexpected dataset meta response (%d): %s", metaRec.Code, metaRec.Body.String())
	}
	execRead := doJSON(t, srv.Router, http.MethodPost, "/api/runtime/v1/datasets/dt-read/execute", map[string]any{}, rtHeaders)
	if execRead.Code != http.StatusOK || !bytes.Contains(execRead.Body.Bytes(), []byte("24.5")) {
		t.Fatalf("expected dt-read execute 200 with telemetry, got %d: %s", execRead.Code, execRead.Body.String())
	}
	// Even when attacker omits `isControl: true`, dt-ctrl is registered as an HTTP control target so allowControl=false MUST block it!
	execCtrlBlocked := doJSON(t, srv.Router, http.MethodPost, "/api/runtime/v1/datasets/dt-ctrl/execute", map[string]any{}, rtHeaders)
	if execCtrlBlocked.Code != http.StatusForbidden {
		t.Fatalf("expected HTTP control target blocked with 403 when allowControl=false, got %d", execCtrlBlocked.Code)
	}

	// 8. Static CAS file served with immutable cache header, while path traversal is rejected with 404.
	fileRec := doJSON(t, srv.Router, http.MethodGet, "/api/runtime/v1/files/"+imgKey, nil, nil)
	if fileRec.Code != http.StatusOK || !bytes.Equal(fileRec.Body.Bytes(), imgBytes) {
		t.Fatalf("expected CAS file 200, got %d", fileRec.Code)
	}
	travRec := doJSON(t, srv.Router, http.MethodGet, "/api/runtime/v1/files/..%2fruntime.db", nil, nil)
	if travRec.Code != http.StatusNotFound {
		t.Fatalf("expected traversal blocked with 404, got %d", travRec.Code)
	}

	// 9. Resetting the link's access token increments policyVersion -> existing runtimeToken is IMMEDIATELY revoked (403)!
	resetRec := doJSON(t, srv.Router, http.MethodPost, "/api/v1/links/"+linkEnv.Data.ID+"/reset-token", nil, adminHeaders)
	if resetRec.Code != http.StatusOK {
		t.Fatalf("reset token failed (%d): %s", resetRec.Code, resetRec.Body.String())
	}
	revokedRec := doJSON(t, srv.Router, http.MethodGet, "/api/runtime/v1/bundle", nil, rtHeaders)
	if revokedRec.Code != http.StatusForbidden {
		t.Fatalf("expected old runtimeToken immediately revoked (403) after token reset, got %d", revokedRec.Code)
	}

	// 10. Data Management endpoints expose Studio-parity CRUD behavior.
	dsListRec := doJSON(t, srv.Router, http.MethodGet, "/api/v1/datasources", nil, adminHeaders)
	if dsListRec.Code != http.StatusOK || !bytes.Contains(dsListRec.Body.Bytes(), []byte("ds-http")) || !bytes.Contains(dsListRec.Body.Bytes(), []byte("createdBy")) {
		t.Fatalf("expected datasources list 200 with Studio shape, got %d: %s", dsListRec.Code, dsListRec.Body.String())
	}
	dsDetailRec := doJSON(t, srv.Router, http.MethodGet, "/api/v1/datasources/ds-http", nil, adminHeaders)
	if dsDetailRec.Code != http.StatusOK || !bytes.Contains(dsDetailRec.Body.Bytes(), []byte("createdAt")) {
		t.Fatalf("expected datasource detail 200, got %d: %s", dsDetailRec.Code, dsDetailRec.Body.String())
	}
	dtListRec := doJSON(t, srv.Router, http.MethodGet, "/api/v1/datasets?datasourceId=ds-http", nil, adminHeaders)
	if dtListRec.Code != http.StatusOK || !bytes.Contains(dtListRec.Body.Bytes(), []byte("dt-read")) {
		t.Fatalf("expected datasets list 200, got %d: %s", dtListRec.Code, dtListRec.Body.String())
	}
	dtDetailRec := doJSON(t, srv.Router, http.MethodGet, "/api/v1/datasets/dt-read", nil, adminHeaders)
	if dtDetailRec.Code != http.StatusOK || !bytes.Contains(dtDetailRec.Body.Bytes(), []byte("/telemetry")) {
		t.Fatalf("expected dataset detail 200, got %d: %s", dtDetailRec.Code, dtDetailRec.Body.String())
	}

	// CRUD parity: create datasource, create/update/status-toggle/delete dataset, delete datasource.
	createDsRec := doJSON(t, srv.Router, http.MethodPost, "/api/v1/datasources", map[string]any{
		"id":     "ds-crud",
		"name":   "CRUD HTTP",
		"type":   "http",
		"status": 1,
		"config": map[string]any{"baseUrl": upstream.URL, "timeoutMs": 3000},
	}, adminHeaders)
	if createDsRec.Code != http.StatusOK {
		t.Fatalf("create datasource failed (%d): %s", createDsRec.Code, createDsRec.Body.String())
	}
	createDtRec := doJSON(t, srv.Router, http.MethodPost, "/api/v1/datasets", map[string]any{
		"id":           "dt-crud",
		"datasourceId": "ds-crud",
		"name":         "CRUD Dataset",
		"dataShape":    "object",
		"queryConfig":  map[string]any{"method": "GET", "path": "/telemetry"},
	}, adminHeaders)
	if createDtRec.Code != http.StatusOK {
		t.Fatalf("create dataset failed (%d): %s", createDtRec.Code, createDtRec.Body.String())
	}
	updateDtRec := doJSON(t, srv.Router, http.MethodPut, "/api/v1/datasets/dt-crud", map[string]any{
		"name": "CRUD Dataset Updated",
	}, adminHeaders)
	if updateDtRec.Code != http.StatusOK || !bytes.Contains(updateDtRec.Body.Bytes(), []byte("CRUD Dataset Updated")) {
		t.Fatalf("update dataset failed (%d): %s", updateDtRec.Code, updateDtRec.Body.String())
	}
	statusDtRec := doJSON(t, srv.Router, http.MethodPatch, "/api/v1/datasets/dt-crud/status", map[string]any{"status": 0}, adminHeaders)
	if statusDtRec.Code != http.StatusOK {
		t.Fatalf("toggle dataset status failed (%d): %s", statusDtRec.Code, statusDtRec.Body.String())
	}
	deleteDtRec := doJSON(t, srv.Router, http.MethodDelete, "/api/v1/datasets/dt-crud", nil, adminHeaders)
	if deleteDtRec.Code != http.StatusOK {
		t.Fatalf("delete dataset failed (%d): %s", deleteDtRec.Code, deleteDtRec.Body.String())
	}
	deleteDsRec := doJSON(t, srv.Router, http.MethodDelete, "/api/v1/datasources/ds-crud", nil, adminHeaders)
	if deleteDsRec.Code != http.StatusOK {
		t.Fatalf("delete datasource failed (%d): %s", deleteDsRec.Code, deleteDsRec.Body.String())
	}

	// Referenced entities still cannot be deleted.
	delDsRec := doJSON(t, srv.Router, http.MethodDelete, "/api/v1/datasources/ds-http", nil, adminHeaders)
	if delDsRec.Code == http.StatusOK {
		t.Fatalf("expected DELETE /datasources/ds-http rejected, got 200")
	}
	delDtRec := doJSON(t, srv.Router, http.MethodDelete, "/api/v1/datasets/dt-read", nil, adminHeaders)
	if delDtRec.Code == http.StatusOK {
		t.Fatalf("expected DELETE /datasets/dt-read rejected, got 200")
	}
}
