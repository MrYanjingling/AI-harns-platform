package importer

import (
	"bytes"
	"context"
	"crypto/sha256"
	"database/sql"
	"encoding/hex"
	"encoding/json"
	"errors"
	"os"
	"path/filepath"
	"testing"
	"time"

	_ "modernc.org/sqlite"

	"harns-platform/pkg/twin/apis/response"
	"harns-platform/pkg/twin/bundle"
	"harns-platform/pkg/twin/dataset"
	"harns-platform/pkg/twin/datasource"
	"harns-platform/pkg/twinruntime/cache"
	"harns-platform/pkg/twinruntime/migrate"
	"harns-platform/pkg/twinruntime/store"
)

func setupTestImporter(t *testing.T) (*Importer, *store.Store, *cache.RuntimeCache, string) {
	t.Helper()
	tmpDir := t.TempDir()
	dbPath := filepath.Join(tmpDir, "rt.db")
	db, err := sql.Open("sqlite", dbPath)
	if err != nil {
		t.Fatalf("open sqlite: %v", err)
	}
	t.Cleanup(func() { _ = db.Close() })
	if err := migrate.Up(context.Background(), db, migrate.DialectSQLite); err != nil {
		t.Fatalf("migrate sqlite: %v", err)
	}
	st := store.New(db, migrate.DialectSQLite)
	rtCache := cache.New(st)
	fileDir := filepath.Join(tmpDir, "files")
	return New(st, rtCache, fileDir), st, rtCache, fileDir
}

func TestImportMergeOverrideHotUpdateAndGC(t *testing.T) {
	ctx := context.Background()
	imp, st, rtCache, fileDir := setupTestImporter(t)

	fileBytes := []byte("glb-binary-content")
	sum := sha256.Sum256(fileBytes)
	fileKey := hex.EncodeToString(sum[:]) + ".glb"
	t0 := time.Date(2026, 5, 1, 10, 0, 0, 0, time.UTC)

	built1 := &bundle.BuiltBundle{
		Manifest: bundle.Manifest{
			FormatVersion:       bundle.FormatVersion,
			PackageID:           "pkg-1",
			BuiltAt:             t0,
			BuiltBy:             "admin",
			ReleaseVersion:      "v1.0.0",
			CredentialsIncluded: true,
			EntrySceneID:        "scene-main",
			Scenes: []bundle.ManifestSceneEntry{
				{ID: "scene-main", Name: "主监控", Category: "scene2d", Mode: "2d", UpdatedAt: t0, ArchivePath: "scenes/scene-main.json"},
				{ID: "scene-popup", Name: "详情弹窗", Category: "scene2d", Mode: "2d", UpdatedAt: t0, ArchivePath: "scenes/scene-popup.json"},
			},
			DatasourceIDs: []string{"ds-1"},
			DatasetIDs:    []string{"dt-1"},
			FileMappings: []bundle.FileMapping{
				{OriginalURL: "/api/v1/files/models/pump.glb", ArchivePath: "files/" + fileKey, FileKey: fileKey, SHA256: hex.EncodeToString(sum[:]), Ext: ".glb", Size: int64(len(fileBytes))},
			},
		},
		Scenes: []*bundle.BundleSceneUnit{
			{
				ID:                 "scene-main",
				Name:               "主监控",
				Category:           "scene2d",
				Mode:               "2d",
				UpdatedAt:          t0,
				Scene:              json.RawMessage(`{"nodes":[]}`),
				ReferencedSceneIDs: []string{"scene-popup"},
				AllowedDatasetIDs:  []string{"dt-1"},
				FileKeys:           []string{fileKey},
			},
			{
				ID:                "scene-popup",
				Name:              "详情弹窗",
				Category:          "scene2d",
				Mode:              "2d",
				UpdatedAt:         t0,
				Scene:             json.RawMessage(`{"nodes":[{"id":"popup-v1"}]}`),
				AllowedDatasetIDs: []string{"dt-1"},
			},
		},
		Datasources: []*datasource.Datasource{
			{
				ID:        "ds-1",
				Name:      "现场数据库",
				Type:      "http",
				Status:    1,
				Config:    json.RawMessage(`{"baseUrl":"http://studio-dev:8080","token":"dev-secret"}`),
				UpdatedAt: t0,
			},
		},
		Datasets: []*dataset.Dataset{
			{
				ID:           "dt-1",
				DatasourceID: "ds-1",
				Name:         "泵站状态",
				Type:         "http",
				DataShape:    "object",
				Status:       1,
				QueryConfig:  json.RawMessage(`{"path":"/status"}`),
				FieldsSchema: []dataset.FieldSchema{{FieldKey: "temp", FieldName: "温度", ValueType: "number"}},
				UpdatedAt:    t0,
			},
		},
		Files: map[string][]byte{
			fileKey: fileBytes,
		},
	}

	zipBytes1, err := bundle.MarshalZip(built1)
	if err != nil {
		t.Fatalf("MarshalZip 1: %v", err)
	}

	res1, err := imp.ImportZip(ctx, bytes.NewReader(zipBytes1), int64(len(zipBytes1)), ImportOptions{Operator: "admin"})
	if err != nil {
		t.Fatalf("ImportZip 1: %v", err)
	}
	if len(res1.ImportedScenes) != 2 || res1.DatasourcesAdded != 1 || res1.DatasetsUpserted != 1 || res1.FilesWritten != 1 {
		t.Fatalf("unexpected res1: %+v", res1)
	}

	// Verify 0 default publish links were created!
	links, err := st.ListLinksByScene(ctx, "scene-main")
	if err != nil {
		t.Fatalf("ListLinksByScene: %v", err)
	}
	if len(links) != 0 {
		t.Fatalf("expected 0 auto-created publish links, got %d", len(links))
	}

	// Manually create a publish link on scene-main, and override ds-1 locally on-site.
	manualLink := &store.PublishLink{
		SceneID:   "scene-main",
		Name:      "大屏电视1",
		AuthMode:  store.AuthModeAccessToken,
		Enabled:   true,
		CreatedBy: "admin",
		UpdatedBy: "admin",
	}
	if err := st.CreateLink(ctx, manualLink); err != nil {
		t.Fatalf("CreateLink: %v", err)
	}
	if _, err := st.DB().ExecContext(ctx, "UPDATE datasource SET config = ? WHERE id = ?", `{"baseUrl":"http://onsite-prod:8080","token":"prod-secret"}`, "ds-1"); err != nil {
		t.Fatalf("simulate local datasource edit: %v", err)
	}

	// Hot-update shared `scene-popup` alone at t2 (`t2 > t1`).
	t1 := t0.Add(10 * time.Minute)
	t2 := t0.Add(20 * time.Minute)
	popupHotUpdate := &bundle.ParsedBundle{
		Manifest: bundle.Manifest{
			FormatVersion:  bundle.FormatVersion,
			PackageID:      "pkg-popup-hot",
			ReleaseVersion: "v1.1.0",
			EntrySceneID:   "scene-popup",
			Scenes:         []bundle.ManifestSceneEntry{{ID: "scene-popup", Name: "详情弹窗V2", UpdatedAt: t2}},
		},
		Scenes: []*bundle.BundleSceneUnit{
			{
				ID:                "scene-popup",
				Name:              "详情弹窗V2",
				Category:          "scene2d",
				Mode:              "2d",
				UpdatedAt:         t2,
				Scene:             json.RawMessage(`{"nodes":[{"id":"popup-v2-hot"}]}`),
				AllowedDatasetIDs: []string{"dt-1"},
			},
		},
	}
	if _, err := imp.ImportParsed(ctx, popupHotUpdate, ImportOptions{Operator: "admin"}); err != nil {
		t.Fatalf("ImportParsed popup hot update: %v", err)
	}

	// Re-import `scene-main` built at t1 (carrying older `scene-popup` at t1 < t2 and scrubbed ds-1 credentials).
	reimportMain := &bundle.ParsedBundle{
		Manifest: bundle.Manifest{
			FormatVersion:       bundle.FormatVersion,
			PackageID:           "pkg-2",
			ReleaseVersion:      "v1.0.5",
			CredentialsIncluded: false,
			EntrySceneID:        "scene-main",
		},
		Scenes: []*bundle.BundleSceneUnit{
			{
				ID:                 "scene-main",
				Name:               "主监控V2",
				Category:           "scene2d",
				Mode:               "2d",
				UpdatedAt:          t1,
				Scene:              json.RawMessage(`{"nodes":[{"id":"main-v2"}]}`),
				ReferencedSceneIDs: []string{"scene-popup"},
				AllowedDatasetIDs:  []string{"dt-1"},
				FileKeys:           []string{fileKey},
			},
			{
				ID:                "scene-popup",
				Name:              "详情弹窗-旧随包版本",
				Category:          "scene2d",
				Mode:              "2d",
				UpdatedAt:         t1, // older than t2!
				Scene:             json.RawMessage(`{"nodes":[{"id":"popup-stale"}]}`),
				AllowedDatasetIDs: []string{"dt-1"},
			},
		},
		Datasources: []*datasource.Datasource{
			{
				ID:        "ds-1",
				Name:      "现场数据库-新名称",
				Type:      "http",
				Status:    1,
				Config:    json.RawMessage(`{"baseUrl":"http://studio-dev:9999","token":""}`),
				UpdatedAt: t1,
			},
		},
	}
	res2, err := imp.ImportParsed(ctx, reimportMain, ImportOptions{ForceOverrideDatasets: false, Operator: "admin"})
	if err != nil {
		t.Fatalf("ImportParsed reimportMain: %v", err)
	}
	if res2.DatasourcesKept != 1 || len(res2.SkippedOlderScenes) != 1 || res2.SkippedOlderScenes[0] != "scene-popup" {
		t.Fatalf("expected ds kept & older popup skipped, got %+v", res2)
	}

	// Verify manual publish link survived untouched!
	linksAfter, _ := st.ListLinksByScene(ctx, "scene-main")
	if len(linksAfter) != 1 || linksAfter[0].PublishCode != manualLink.PublishCode {
		t.Fatalf("expected existing publish link preserved, got %+v", linksAfter)
	}
	// Verify existing datasource config was preserved when forceOverrideDatasets=false!
	rds, _ := st.GetRuntimeDatasource(ctx, "ds-1")
	if !bytes.Contains(rds.Datasource.Config, []byte("onsite-prod:8080")) {
		t.Fatalf("expected existing datasource config preserved, got %s", string(rds.Datasource.Config))
	}
	// Verify popup was NOT downgraded from V2!
	popupSc := rtCache.GetScene("scene-popup")
	if popupSc == nil || popupSc.Name != "详情弹窗V2" {
		t.Fatalf("expected newer popup V2 preserved, got %+v", popupSc)
	}

	// Attempt to delete `scene-popup` without force while `scene-main` still references it -> must return 409 Conflict!
	_, delErr := imp.DeleteScene(ctx, "scene-popup", false)
	var apiErr *response.APIError
	if !errors.As(delErr, &apiErr) || apiErr.HTTPStatus != 409 {
		t.Fatalf("expected 409 Conflict deleting referenced scene-popup, got %v", delErr)
	}

	// Delete `scene-main` -> ds-1 & dt-1 are still used by `scene-popup`, while CAS file is used ONLY by `scene-main` so file is GC'd!
	gcMain, err := imp.DeleteScene(ctx, "scene-main", false)
	if err != nil {
		t.Fatalf("DeleteScene scene-main: %v", err)
	}
	if len(gcMain.DeletedFiles) != 1 || len(gcMain.DeletedDatasources) != 0 || len(gcMain.DeletedDatasets) != 0 {
		t.Fatalf("unexpected GC result after deleting scene-main: %+v", gcMain)
	}
	if _, statErr := os.Stat(filepath.Join(fileDir, fileKey)); !os.IsNotExist(statErr) {
		t.Fatalf("expected orphan CAS file removed from disk")
	}

	// Now delete `scene-popup` -> ds-1 and dt-1 drop to 0 references and are GC'd!
	gcPopup, err := imp.DeleteScene(ctx, "scene-popup", false)
	if err != nil {
		t.Fatalf("DeleteScene scene-popup: %v", err)
	}
	if len(gcPopup.DeletedDatasources) != 1 || len(gcPopup.DeletedDatasets) != 1 {
		t.Fatalf("expected ds-1 & dt-1 GC'd after last scene deleted, got %+v", gcPopup)
	}
}

func TestImportReplacesSceneDepsAndGCsUnreferencedCASFile(t *testing.T) {
	ctx := context.Background()
	imp, _, _, fileDir := setupTestImporter(t)

	file1 := []byte("file-v1")
	sum1 := sha256.Sum256(file1)
	key1 := hex.EncodeToString(sum1[:]) + ".txt"
	file2 := []byte("file-v2")
	sum2 := sha256.Sum256(file2)
	key2 := hex.EncodeToString(sum2[:]) + ".txt"
	t0 := time.Date(2026, 5, 1, 10, 0, 0, 0, time.UTC)
	t1 := t0.Add(time.Minute)
	t2 := t0.Add(2 * time.Minute)

	makeBundle := func(pkg, sceneID string, at time.Time, fileKey string, data []byte) *bundle.ParsedBundle {
		return &bundle.ParsedBundle{
			Manifest: bundle.Manifest{
				FormatVersion:  bundle.FormatVersion,
				PackageID:      pkg,
				ReleaseVersion: "v1.0.0",
				EntrySceneID:   sceneID,
			},
			Scenes: []*bundle.BundleSceneUnit{
				{
					ID:        sceneID,
					Name:      sceneID,
					Category:  "scene2d",
					Mode:      "2d",
					UpdatedAt: at,
					Scene:     json.RawMessage(`{"nodes":[]}`),
					FileKeys:  []string{fileKey},
				},
			},
			Files: map[string][]byte{fileKey: data},
		}
	}

	// A and B both reference file1.
	first := makeBundle("pkg-1", "scene-a", t0, key1, file1)
	first.Scenes = append(first.Scenes, &bundle.BundleSceneUnit{
		ID:        "scene-b",
		Name:      "scene-b",
		Category:  "scene2d",
		Mode:      "2d",
		UpdatedAt: t0,
		Scene:     json.RawMessage(`{"nodes":[]}`),
		FileKeys:  []string{key1},
	})
	if _, err := imp.ImportParsed(ctx, first, ImportOptions{Operator: "admin"}); err != nil {
		t.Fatalf("import initial bundle: %v", err)
	}
	if _, err := os.Stat(filepath.Join(fileDir, key1)); err != nil {
		t.Fatalf("expected file1 to exist: %v", err)
	}

	// Re-import A with file2: file1 is still referenced by B, so it must remain.
	resA, err := imp.ImportParsed(ctx, makeBundle("pkg-2", "scene-a", t1, key2, file2), ImportOptions{Operator: "admin"})
	if err != nil {
		t.Fatalf("reimport scene-a: %v", err)
	}
	if resA.FilesDeleted != 0 {
		t.Fatalf("expected no file deleted while scene-b still references file1, got %d", resA.FilesDeleted)
	}
	if _, err := os.Stat(filepath.Join(fileDir, key1)); err != nil {
		t.Fatalf("expected file1 to remain: %v", err)
	}
	if _, err := os.Stat(filepath.Join(fileDir, key2)); err != nil {
		t.Fatalf("expected file2 to exist: %v", err)
	}

	// Re-import B with file2: file1 now has no references and must be removed.
	resB, err := imp.ImportParsed(ctx, makeBundle("pkg-3", "scene-b", t2, key2, file2), ImportOptions{Operator: "admin"})
	if err != nil {
		t.Fatalf("reimport scene-b: %v", err)
	}
	if resB.FilesDeleted != 1 {
		t.Fatalf("expected file1 deleted after last reference replaced, got %d", resB.FilesDeleted)
	}
	if _, err := os.Stat(filepath.Join(fileDir, key1)); !os.IsNotExist(err) {
		t.Fatalf("expected file1 to be removed, stat err=%v", err)
	}
	if _, err := os.Stat(filepath.Join(fileDir, key2)); err != nil {
		t.Fatalf("expected file2 to remain: %v", err)
	}
}
