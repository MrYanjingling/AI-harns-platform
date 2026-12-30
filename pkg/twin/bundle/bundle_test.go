package bundle

import (
	"archive/zip"
	"bytes"
	"context"
	"crypto/sha256"
	"database/sql"
	"encoding/hex"
	"encoding/json"
	"io"
	"strings"
	"testing"
	"time"

	_ "modernc.org/sqlite"

	"harns-platform/pkg/twin/apis"
	"harns-platform/pkg/twin/auth"
	"harns-platform/pkg/twin/dataset"
	"harns-platform/pkg/twin/datasource"
	"harns-platform/pkg/twin/file"
	"harns-platform/pkg/twin/resource"
	"harns-platform/pkg/twin/scene"
	"harns-platform/pkg/twin/user"
)

// ── In-memory test stubs for Scanner ──

type stubSceneSource struct {
	items map[string]*scene.Scene
}

func (s *stubSceneSource) GetRecord(_ context.Context, id string) (*scene.Scene, json.RawMessage, error) {
	rec, ok := s.items[id]
	if !ok {
		return nil, nil, io.EOF
	}
	return rec, json.RawMessage(rec.Content), nil
}

func (s *stubSceneSource) List(_ context.Context, _ scene.SceneListQuery) (*apis.PageResult[*scene.SceneSummary], error) {
	list := make([]*scene.SceneSummary, 0, len(s.items))
	for _, item := range s.items {
		list = append(list, &scene.SceneSummary{
			ID:            item.ID,
			Name:          item.Name,
			SceneCategory: item.Category,
			Mode:          item.Mode,
			UpdatedAt:     item.UpdatedAt,
		})
	}
	return apis.NewPageResult(list, int64(len(list)), apis.PageQuery{}), nil
}

type stubResourceSource struct {
	details map[string]*resource.AssetDetail
}

func (s *stubResourceSource) GetAssetDetail(_ context.Context, id string) (*resource.AssetDetail, error) {
	d, ok := s.details[id]
	if !ok {
		return nil, io.EOF
	}
	return d, nil
}

func (s *stubResourceSource) ListAssets(_ context.Context, _ resource.AssetListQuery) (*apis.PageResult[*resource.Asset], error) {
	list := make([]*resource.Asset, 0, len(s.details))
	for _, d := range s.details {
		list = append(list, d.Meta)
	}
	return apis.NewPageResult(list, int64(len(list)), apis.PageQuery{}), nil
}

type stubDatasetSource struct {
	items map[string]*dataset.Dataset
}

func (s *stubDatasetSource) GetByID(_ context.Context, id string) (*dataset.Dataset, error) {
	d, ok := s.items[id]
	if !ok {
		return nil, io.EOF
	}
	return d, nil
}

func (s *stubDatasetSource) List(_ context.Context, _ dataset.ListQuery) (apis.PageResult[*dataset.Dataset], error) {
	list := make([]*dataset.Dataset, 0, len(s.items))
	for _, d := range s.items {
		list = append(list, d)
	}
	return *apis.NewPageResult(list, int64(len(list)), apis.PageQuery{}), nil
}

type stubDatasourceSource struct {
	items map[string]*datasource.Datasource
}

func (s *stubDatasourceSource) GetByID(_ context.Context, id string) (*datasource.Datasource, error) {
	d, ok := s.items[id]
	if !ok {
		return nil, io.EOF
	}
	return d, nil
}

type stubFileSource struct {
	blobs map[string][]byte
}

func (s *stubFileSource) Get(_ context.Context, objectKey string) (io.ReadCloser, string, int64, error) {
	b, ok := s.blobs[objectKey]
	if !ok {
		return nil, "", 0, file.ErrNotFound
	}
	return io.NopCloser(bytes.NewReader(b)), "image/png", int64(len(b)), nil
}

func TestBundleRoundTrip_CycleRelatedScenes_And_SingleSceneHotUpdate(t *testing.T) {
	ctx := context.Background()
	now := time.Date(2026, 12, 29, 3, 0, 0, 0, time.UTC)

	imgBytes := []byte("fake-png-pipe-texture-bytes")
	imgSum := sha256.Sum256(imgBytes)
	expectedFileKey := hex.EncodeToString(imgSum[:]) + ".png"

	files := &stubFileSource{
		blobs: map[string][]byte{
			"images/01PIPEBG.png": imgBytes,
		},
	}

	resources := &stubResourceSource{
		details: map[string]*resource.AssetDetail{
			"asset_pipe_icon": {
				Meta: &resource.Asset{
					ID:           "asset_pipe_icon",
					Kind:         "symbol",
					Name:         "水流管道图标",
					CategoryName: "管道",
					CanvasMode:   "2d",
					ThumbnailURL: "/api/v1/files/images/01PIPEBG.png",
					CreatedAt:    now,
					UpdatedAt:    now,
				},
				Content: json.RawMessage(`{
					"width": 120,
					"height": 40,
					"nodes2d": [{"id": "n_pipe_img", "type": "image", "imageUrl": "/api/v1/files/images/01PIPEBG.png"}],
					"states": [{"id": "st_cold", "name": "冷水"}, {"id": "st_warm", "name": "温水"}],
					"dataBindings": [{"key": "valveOpen", "type": "boolean", "value": false}],
					"animBindings": [{"id": "anim_flow", "name": "水流", "type": "dashOffset"}]
				}`),
			},
			"asset_detail_panel": {
				Meta: &resource.Asset{
					ID:         "asset_detail_panel",
					Kind:       "panel",
					Name:       "水泵快捷面板",
					CanvasMode: "2d",
					CreatedAt:  now,
					UpdatedAt:  now,
				},
				Content: json.RawMessage(`{
					"width": 320,
					"height": 200,
					"nodes2d": []
				}`),
			},
		},
	}

	datasources := &stubDatasourceSource{
		items: map[string]*datasource.Datasource{
			"ds_gw_1": {
				ID:        "ds_gw_1",
				Name:      "1号车间网关",
				Type:      datasource.TypeHarnsGateway,
				Status:    1,
				Config:    json.RawMessage(`{"endpoint":"http://192.168.1.10:32200","password":"secret-gw-pwd","apiToken":"tok-123"}`),
				UpdatedAt: now,
			},
			"ds_http_1": {
				ID:        "ds_http_1",
				Name:      "工单HTTP服务",
				Type:      datasource.TypeHTTP,
				Status:    1,
				Config:    json.RawMessage(`{"baseUrl":"http://192.168.1.20:8080","token":"http-secret-token"}`),
				UpdatedAt: now,
			},
		},
	}

	datasets := &stubDatasetSource{
		items: map[string]*dataset.Dataset{
			"dt_plc_1": {
				ID:           "dt_plc_1",
				DatasourceID: "ds_gw_1",
				Name:         "制冷站PLC采集",
				Type:         datasource.TypeHarnsGateway,
				DataShape:    "object",
				Status:       1,
				QueryConfig:  json.RawMessage(`{"collectionId":"col_1"}`),
				FieldsSchema: []dataset.FieldSchema{
					{FieldKey: "valve_switch", FieldName: "阀门开关", ValueType: "boolean", Writable: true},
				},
				UpdatedAt: now,
			},
			"dt_popup_http": {
				ID:           "dt_popup_http",
				DatasourceID: "ds_http_1",
				Name:         "机组维保记录",
				Type:         datasource.TypeHTTP,
				DataShape:    "array",
				Status:       1,
				QueryConfig:  json.RawMessage(`{"method":"GET","path":"/api/maint"}`),
				UpdatedAt:    now,
			},
		},
	}

	// Build 3 flat scenes:
	// Scene A (entry) -> jumps to Scene B & opens popup Scene C
	// Scene B -> has "Back to Home" jumping back to Scene A (cycle A <-> B!)
	// Scene C -> binds dataset dt_popup_http
	scenes := &stubSceneSource{
		items: map[string]*scene.Scene{
			"scene_a": {
				ID:           "scene_a",
				Category:     "scada",
				Name:         "制冷站总览",
				Mode:         "2d",
				NodeCount:    3,
				ThumbnailURL: "/api/v1/files/images/01PIPEBG.png",
				UpdatedAt:    now,
				Content: []byte(`{
					"id": "scene_a",
					"mode": "2d",
					"connections": [
						{"id": "conn_plc", "name": "PLC主连接", "datasetId": "dt_plc_1"}
					],
					"nodes2d": [
						{
							"id": "node_pipe",
							"type": "resource-instance",
							"resourceAssetId": "asset_pipe_icon",
							"bindings": [
								{
									"id": "b1",
									"property": "attr:valveOpen",
									"sourceType": "dataset",
									"datasetConfig": {
										"items": [{"variate": "v1", "datasetId": "dt_plc_1", "fieldKey": "valve_switch"}]
									}
								}
							]
						},
						{
							"id": "node_switch",
							"type": "switch",
							"interactiveActions": {
								"onChange": [
									{
										"id": "act_ctrl",
										"type": "issuingControl",
										"params": {
											"transport": "harnsGateway",
											"datasetId": "conn_plc",
											"variableName": "point@valve_switch",
											"valueMode": "widget"
										}
									},
									{
										"id": "act_panel",
										"type": "showPanel2d",
										"params": {
											"panel": "水泵快捷面板"
										}
									}
								],
								"onClick": [
									{"id": "act_to_b", "type": "switchPage", "targetSceneId": "scene_b"},
									{"id": "act_popup_c", "type": "openDialog", "targetSceneId": "机组弹窗C"}
								]
							}
						}
					]
				}`),
			},
			"scene_b": {
				ID:        "scene_b",
				Category:  "scada",
				Name:      "2号分区画面",
				Mode:      "2d",
				NodeCount: 1,
				UpdatedAt: now,
				Content: []byte(`{
					"id": "scene_b",
					"mode": "2d",
					"nodes2d": [
						{
							"id": "btn_back",
							"type": "button",
							"interactiveActions": {
								"onClick": [
									{"id": "act_back_a", "type": "switchPage", "targetSceneId": "scene_a"}
								]
							}
						}
					]
				}`),
			},
			"scene_c": {
				ID:        "scene_c",
				Category:  "scada",
				Name:      "机组弹窗C",
				Mode:      "2d",
				NodeCount: 1,
				UpdatedAt: now,
				Content: []byte(`{
					"id": "scene_c",
					"mode": "2d",
					"nodes2d": [
						{
							"id": "tbl_maint",
							"type": "table",
							"bindings": [
								{
									"id": "b_c1",
									"property": "data",
									"sourceType": "dataset",
									"datasetConfig": {
										"items": [{"variate": "v1", "datasetId": "dt_popup_http", "fieldKey": "id"}]
									}
								}
							]
						}
					]
				}`),
			},
		},
	}

	scanner := NewScanner(scenes, resources, datasets, datasources, files)

	// 1. Build with IncludeRelatedScenes=true and IncludeCredentials=false (verify cycle handling & credential scrubbing).
	built, err := scanner.Build(ctx, BuildOptions{
		EntrySceneID:         "scene_a",
		IncludeRelatedScenes: true,
		IncludeCredentials:   false,
		ReleaseVersion:       "v2",
		ReleaseNote:          "test bundle",
		Operator:             "admin",
	})
	if err != nil {
		t.Fatalf("Build failed: %v", err)
	}
	if len(built.Scenes) != 3 {
		t.Fatalf("expected 3 flat scene units (A, B, C), got %d", len(built.Scenes))
	}

	zipBytes, err := MarshalZip(built)
	if err != nil {
		t.Fatalf("MarshalZip failed: %v", err)
	}

	parsed, err := UnmarshalZip(zipBytes)
	if err != nil {
		t.Fatalf("UnmarshalZip failed: %v", err)
	}

	if parsed.Manifest.EntrySceneID != "scene_a" || parsed.Manifest.ReleaseVersion != "v2" {
		t.Fatalf("unexpected manifest: %+v", parsed.Manifest)
	}
	if len(parsed.Datasources) != 2 || len(parsed.Datasets) != 2 {
		t.Fatalf("expected 2 datasources and 2 datasets, got ds=%d dt=%d", len(parsed.Datasources), len(parsed.Datasets))
	}
	for _, ds := range parsed.Datasources {
		cfgStr := string(ds.Config)
		if strings.Contains(cfgStr, "secret-gw-pwd") || strings.Contains(cfgStr, "tok-123") || strings.Contains(cfgStr, "http-secret-token") {
			t.Fatalf("expected datasource credentials to be scrubbed when IncludeCredentials=false, got %s", cfgStr)
		}
	}
	if _, ok := parsed.Files[expectedFileKey]; !ok {
		t.Fatalf("expected content-addressed file %s in parsed.Files", expectedFileKey)
	}

	// Verify Scene A unit details: URL rewrite, inlined symbol + panel, referenced scenes B & C, dataset & control whitelist.
	var unitA *BundleSceneUnit
	for _, u := range parsed.Scenes {
		if u.ID == "scene_a" {
			unitA = u
		}
	}
	if unitA == nil {
		t.Fatalf("scene_a unit missing")
	}
	if unitA.ThumbnailURL != RuntimeFilesPrefix+expectedFileKey {
		t.Fatalf("expected rewritten thumbnailUrl %s, got %s", RuntimeFilesPrefix+expectedFileKey, unitA.ThumbnailURL)
	}
	if len(unitA.Resources) != 2 {
		t.Fatalf("expected 2 inlined resources (pipe icon + panel), got %d", len(unitA.Resources))
	}
	if !strings.Contains(string(unitA.Resources[0])+string(unitA.Resources[1]), RuntimeFilesPrefix+expectedFileKey) {
		t.Fatalf("expected file URL inside inlined resource to be rewritten to %s", RuntimeFilesPrefix+expectedFileKey)
	}
	if len(unitA.ReferencedSceneIDs) != 2 || unitA.ReferencedSceneIDs[0] != "scene_b" || unitA.ReferencedSceneIDs[1] != "scene_c" {
		t.Fatalf("expected scene_a referencedSceneIds [scene_b scene_c], got %v", unitA.ReferencedSceneIDs)
	}
	if len(unitA.AllowedControlTargets) != 1 ||
		unitA.AllowedControlTargets[0].DatasetID != "dt_plc_1" ||
		!unitA.AllowedControlTargets[0].AllowsVariable("valve_switch") ||
		unitA.AllowedControlTargets[0].AllowsVariable("other_var") {
		t.Fatalf("unexpected control target whitelist: %+v", unitA.AllowedControlTargets)
	}

	// 2. Build single-scene hot-update package for popup C only (IncludeRelatedScenes=false).
	onlyC, err := scanner.Build(ctx, BuildOptions{
		EntrySceneID:         "scene_c",
		IncludeRelatedScenes: false,
		IncludeCredentials:   true,
		ReleaseVersion:       "v3",
	})
	if err != nil {
		t.Fatalf("Build single scene C failed: %v", err)
	}
	if len(onlyC.Scenes) != 1 || onlyC.Scenes[0].ID != "scene_c" {
		t.Fatalf("expected only scene_c in single-scene package, got %d", len(onlyC.Scenes))
	}
	if len(onlyC.Datasets) != 1 || onlyC.Datasets[0].ID != "dt_popup_http" {
		t.Fatalf("expected only dt_popup_http in scene_c package, got %+v", onlyC.Datasets)
	}
}

func TestBundleReader_RejectsZipSlipAndTamperedChecksum(t *testing.T) {
	// 1. ZipSlip path traversal must be rejected.
	var slipBuf bytes.Buffer
	zw := zip.NewWriter(&slipBuf)
	fw, _ := zw.Create("../evil.json")
	_, _ = fw.Write([]byte(`{}`))
	_ = zw.Close()

	if _, err := UnmarshalZip(slipBuf.Bytes()); err == nil || !strings.Contains(err.Error(), "illegal path") {
		t.Fatalf("expected ZipSlip archive to be rejected, got err=%v", err)
	}

	// 2. Tampered file content must fail checksum verification.
	validBundle := &BuiltBundle{
		Manifest: Manifest{
			FormatVersion: FormatVersion,
			PackageID:     "pkg_1",
			BuiltAt:       time.Now().UTC(),
			EntrySceneID:  "sc_1",
			Scenes: []ManifestSceneEntry{
				{ID: "sc_1", Name: "S1", ArchivePath: "scenes/sc_1.json"},
			},
		},
		Scenes: []*BundleSceneUnit{
			{ID: "sc_1", Name: "S1", Scene: json.RawMessage(`{"id":"sc_1"}`)},
		},
	}
	rawZip, err := MarshalZip(validBundle)
	if err != nil {
		t.Fatalf("MarshalZip: %v", err)
	}
	zr, _ := zip.NewReader(bytes.NewReader(rawZip), int64(len(rawZip)))
	var tamperedBuf bytes.Buffer
	tzw := zip.NewWriter(&tamperedBuf)
	for _, zf := range zr.File {
		rc, _ := zf.Open()
		data, _ := io.ReadAll(rc)
		_ = rc.Close()
		if zf.Name == "scenes/sc_1.json" {
			data = []byte(`{"id":"sc_1","tampered":true}`)
		}
		w, _ := tzw.Create(zf.Name)
		_, _ = w.Write(data)
	}
	_ = tzw.Close()

	if _, err := UnmarshalZip(tamperedBuf.Bytes()); err == nil || !strings.Contains(err.Error(), "checksum mismatch") {
		t.Fatalf("expected checksum mismatch error, got %v", err)
	}
}

func TestSharedStores_SQLiteCompatibility(t *testing.T) {
	db, err := sql.Open("sqlite", ":memory:")
	if err != nil {
		t.Fatalf("open sqlite: %v", err)
	}
	defer func() { _ = db.Close() }()

	ddl := `
	CREATE TABLE users (
		id VARCHAR(64) PRIMARY KEY,
		version INT NOT NULL DEFAULT 0,
		user_name VARCHAR(64) NOT NULL UNIQUE,
		password VARCHAR(255) NOT NULL,
		user_no VARCHAR(64) NOT NULL DEFAULT '',
		nick_name VARCHAR(128) NOT NULL DEFAULT '',
		gender VARCHAR(16) NOT NULL DEFAULT '',
		mail VARCHAR(128) NOT NULL DEFAULT '',
		phone VARCHAR(32) NOT NULL DEFAULT '',
		note TEXT NOT NULL DEFAULT '',
		last_login_time DATETIME NULL,
		login_failure_times INT NOT NULL DEFAULT 0,
		locked_until DATETIME NULL,
		expire_times INT NOT NULL DEFAULT 0,
		status VARCHAR(16) NOT NULL DEFAULT 'enabled',
		created_user VARCHAR(64) NOT NULL DEFAULT 'system',
		updated_user VARCHAR(64) NOT NULL DEFAULT 'system',
		created_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
		updated_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
	);
	CREATE TABLE runtime_session (
		session_id VARCHAR(64) PRIMARY KEY,
		user_id VARCHAR(64) NOT NULL,
		user_name VARCHAR(64) NOT NULL,
		ip VARCHAR(64) NOT NULL DEFAULT '',
		user_agent VARCHAR(255) NOT NULL DEFAULT '',
		login_at DATETIME NOT NULL,
		expires_at DATETIME NULL,
		created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
	);
	CREATE TABLE datasource (
		id VARCHAR(64) PRIMARY KEY,
		name VARCHAR(128) NOT NULL,
		type VARCHAR(32) NOT NULL,
		db_type VARCHAR(32) NULL,
		status INT NOT NULL DEFAULT 1,
		config TEXT NOT NULL,
		last_connect_status INT NOT NULL DEFAULT 0,
		last_connect_error TEXT NULL,
		last_connect_time DATETIME NULL,
		description TEXT NULL,
		created_by VARCHAR(64) NOT NULL DEFAULT '',
		updated_by VARCHAR(64) NOT NULL DEFAULT '',
		created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
		updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
	);
	CREATE TABLE dataset (
		id VARCHAR(64) PRIMARY KEY,
		datasource_id VARCHAR(64) NOT NULL,
		name VARCHAR(128) NOT NULL,
		type VARCHAR(32) NOT NULL,
		purpose INT NOT NULL DEFAULT 1,
		data_shape VARCHAR(32) NOT NULL DEFAULT 'object',
		refresh_interval_ms INT NOT NULL DEFAULT 0,
		status INT NOT NULL DEFAULT 1,
		query_config TEXT NOT NULL,
		description TEXT NULL,
		created_by VARCHAR(64) NOT NULL DEFAULT '',
		updated_by VARCHAR(64) NOT NULL DEFAULT '',
		created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
		updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
	);
	CREATE TABLE dataset_field (
		id VARCHAR(64) PRIMARY KEY,
		dataset_id VARCHAR(64) NOT NULL,
		field_key VARCHAR(128) NOT NULL,
		field_name VARCHAR(128) NOT NULL,
		value_type VARCHAR(32) NOT NULL,
		raw_data_type VARCHAR(64) NULL,
		access_mode VARCHAR(32) NULL,
		writable INT NOT NULL DEFAULT 0,
		unit VARCHAR(32) NULL,
		sample_value TEXT NULL,
		sort_order INT NOT NULL DEFAULT 0
	);
	`
	if _, err := db.Exec(ddl); err != nil {
		t.Fatalf("create sqlite tables: %v", err)
	}

	ctx := context.Background()

	// 1. User store + SQLSessionStore auth round-trip on SQLite.
	uStore := user.NewSQLStore(db)
	uSvc := user.NewService(uStore)
	createdUser, err := uSvc.Create(ctx, user.CreateUserRequest{
		UserName: "rtadmin",
		Password: "Password@123",
		UserNo:   "U001",
		NickName: "运行态管理员",
	}, "system")
	if err != nil {
		t.Fatalf("user.Create on SQLite: %v", err)
	}
	authSvc, err := auth.NewServiceWithSessionStore(uSvc, auth.NewSQLSessionStore(db), auth.Config{
		TokenSecret:   "runtime-test-jwt-secret-key-2026",
		ExpireMinutes: 60,
	})
	if err != nil {
		t.Fatalf("auth.NewServiceWithSessionStore: %v", err)
	}
	tok, loggedIn, err := authSvc.Login(ctx, "rtadmin", "Password@123", "127.0.0.1", "go-test")
	if err != nil || loggedIn.ID != createdUser.ID {
		t.Fatalf("auth.Login on SQLite failed: %v", err)
	}
	if _, err := authSvc.Verify(ctx, tok); err != nil {
		t.Fatalf("auth.Verify on SQLite failed: %v", err)
	}
	if err := authSvc.Logout(ctx, tok); err != nil {
		t.Fatalf("auth.Logout on SQLite failed: %v", err)
	}
	if _, err := authSvc.Verify(ctx, tok); err == nil {
		t.Fatalf("expected revoked session in SQLSessionStore to fail Verify")
	}

	// 2. Datasource + Dataset store round-trip on SQLite.
	dsStore := datasource.NewSQLStore(db)
	if err := dsStore.Create(ctx, &datasource.Datasource{
		ID:     "ds_1",
		Name:   "SQLite网关源",
		Type:   datasource.TypeHarnsGateway,
		Status: 1,
		Config: json.RawMessage(`{"endpoint":"http://127.0.0.1:32200"}`),
	}); err != nil {
		t.Fatalf("datasource.Create on SQLite: %v", err)
	}
	dtStore := dataset.NewSQLiteStore(db)
	if err := dtStore.Create(ctx, &dataset.Dataset{
		ID:           "dt_1",
		DatasourceID: "ds_1",
		Name:         "SQLite数据集",
		Type:         datasource.TypeHarnsGateway,
		DataShape:    "object",
		Status:       1,
		QueryConfig:  json.RawMessage(`{"collectionId":"col_99"}`),
		FieldsSchema: []dataset.FieldSchema{
			{FieldKey: "temp", FieldName: "温度", ValueType: "number", Writable: false},
		},
	}); err != nil {
		t.Fatalf("dataset.Create on SQLite: %v", err)
	}
	foundByCol, err := dtStore.GetByCollectionRef(ctx, "ds_1", "col_99")
	if err != nil || foundByCol == nil || foundByCol.ID != "dt_1" || len(foundByCol.FieldsSchema) != 1 {
		t.Fatalf("dataset.GetByCollectionRef on SQLite failed: found=%+v err=%v", foundByCol, err)
	}
}
