package publish_test

import (
	"context"
	"database/sql"
	"encoding/json"
	"io"
	"net/http/httptest"
	"path/filepath"
	"testing"
	"time"

	"github.com/gin-gonic/gin"
	_ "modernc.org/sqlite"

	"harns-platform/pkg/twin/apis"
	"harns-platform/pkg/twin/auth"
	"harns-platform/pkg/twin/bundle"
	"harns-platform/pkg/twin/publish"
	"harns-platform/pkg/twin/scene"
	"harns-platform/pkg/twinruntime/migrate"
	rtweb "harns-platform/pkg/twinruntime/web"
)

type fakeScenes struct {
	items map[string]*scene.Scene
}

func (f *fakeScenes) GetRecord(_ context.Context, id string) (*scene.Scene, json.RawMessage, error) {
	sc, ok := f.items[id]
	if !ok {
		return nil, nil, io.EOF
	}
	return sc, json.RawMessage(sc.Content), nil
}

func (f *fakeScenes) List(_ context.Context, _ scene.SceneListQuery) (*apis.PageResult[*scene.SceneSummary], error) {
	out := make([]*scene.SceneSummary, 0, len(f.items))
	for _, sc := range f.items {
		out = append(out, &scene.SceneSummary{
			ID:            sc.ID,
			Name:          sc.Name,
			SceneCategory: sc.Category,
			Mode:          sc.Mode,
			UpdatedAt:     sc.UpdatedAt,
		})
	}
	return apis.NewPageResult(out, int64(len(out)), apis.PageQuery{}), nil
}

func TestStudioPublishPreviewExportAndPushToRuntime(t *testing.T) {
	gin.SetMode(gin.TestMode)
	ctx := context.Background()

	// Spin up an embedded harns-twin-runtime HTTP server on SQLite.
	tmpDir := t.TempDir()
	db, err := sql.Open("sqlite", filepath.Join(tmpDir, "rt.db"))
	if err != nil {
		t.Fatalf("open sqlite: %v", err)
	}
	t.Cleanup(func() { _ = db.Close() })
	if err := migrate.Up(ctx, db, migrate.DialectSQLite); err != nil {
		t.Fatalf("migrate: %v", err)
	}

	rtSrv, err := rtweb.NewServer(gin.New(), rtweb.Dependencies{
		Port:          "0",
		FileDir:       filepath.Join(tmpDir, "files"),
		StorageDriver: migrate.DialectSQLite,
		DB:            db,
		Security: auth.Config{
			TokenSecret:   "0123456789abcdef0123456789abcdef",
			ExpireMinutes: 60,
		},
	})
	if err != nil {
		t.Fatalf("rtweb.NewServer: %v", err)
	}
	httpSrv := httptest.NewServer(rtSrv.Router)
	t.Cleanup(httpSrv.Close)

	now := time.Now().UTC()
	scenes := &fakeScenes{
		items: map[string]*scene.Scene{
			"sc-dashboard": {
				ID:        "sc-dashboard",
				Name:      "智慧工厂总览",
				Category:  "dashboard",
				Mode:      "2d",
				NodeCount: 5,
				UpdatedAt: now,
				Content:   json.RawMessage(`{"id":"sc-dashboard","mode":"2d","nodes2d":[{"id":"btn1","interactiveActions":{"onClick":[{"type":"openDialog","targetSceneId":"sc-modal"}]}}],"nodes3d":[]}`),
			},
			"sc-modal": {
				ID:        "sc-modal",
				Name:      "设备详情窗",
				Category:  "scada",
				Mode:      "2d",
				NodeCount: 2,
				UpdatedAt: now,
				Content:   json.RawMessage(`{"id":"sc-modal","mode":"2d","nodes2d":[],"nodes3d":[]}`),
			},
		},
	}

	scanner := bundle.NewScanner(scenes, nil, nil, nil, nil)
	rtMeta := rtSrv.RuntimeMeta()
	if rtMeta == nil {
		t.Fatalf("expected runtime meta to be initialized")
	}
	svc := publish.NewService(scanner, publish.RuntimeTargetConfig{
		Endpoint:  httpSrv.URL,
		AdminURL:  httpSrv.URL,
		RuntimeID: rtMeta.ID,
		Secret:    rtMeta.Secret,
	})

	// 1. Preview detects related scene `sc-modal` and `runtimeConfigured = true`.
	prev, err := svc.Preview(ctx, "sc-dashboard")
	if err != nil {
		t.Fatalf("Preview: %v", err)
	}
	if !prev.RuntimeConfigured || len(prev.Preview.RelatedScenes) != 1 || prev.Preview.RelatedScenes[0].ID != "sc-modal" {
		t.Fatalf("unexpected preview: %+v", prev)
	}

	// 2. BuildArchive produces a valid, checksum-verified .twinpkg.
	zipBytes, fileName, err := svc.BuildArchive(ctx, "sc-dashboard", publish.ExportRequest{
		IncludeRelatedScenes: true,
		ReleaseVersion:       "v2.0.0",
	}, "admin")
	if err != nil {
		t.Fatalf("BuildArchive: %v", err)
	}
	if len(zipBytes) == 0 || fileName == "" {
		t.Fatalf("expected non-empty zip archive & filename")
	}

	// 3. PushToRuntime pushes directly into harns-twin-runtime!
	pushRes, err := svc.PushToRuntime(ctx, "sc-dashboard", publish.PushRequest{
		ExportRequest: publish.ExportRequest{
			IncludeRelatedScenes: true,
			ReleaseVersion:       "v2.0.0",
			ReleaseNote:          "首次联调发布",
		},
	}, "admin")
	if err != nil {
		t.Fatalf("PushToRuntime: %v", err)
	}
	if pushRes.RuntimeAdminURL != httpSrv.URL {
		t.Fatalf("unexpected runtimeAdminUrl: %s", pushRes.RuntimeAdminURL)
	}
	if rtSrv.RuntimeCache().GetScene("sc-dashboard") == nil || rtSrv.RuntimeCache().GetScene("sc-modal") == nil {
		t.Fatalf("expected both sc-dashboard and sc-modal live in harns-twin-runtime cache after push")
	}
}
