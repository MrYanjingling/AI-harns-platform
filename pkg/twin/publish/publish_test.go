package publish_test

import (
	"context"
	"encoding/json"
	"io"
	"testing"
	"time"

	"harns-platform/pkg/twin/apis"
	"harns-platform/pkg/twin/bundle"
	"harns-platform/pkg/twin/publish"
	"harns-platform/pkg/twin/scene"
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

func TestStudioPublishExport(t *testing.T) {
	ctx := context.Background()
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
	svc := publish.NewService(scanner)

	zipBytes, fileName, err := svc.BuildArchive(ctx, "sc-dashboard", "v2.0.0", nil, "admin")
	if err != nil {
		t.Fatalf("BuildArchive: %v", err)
	}
	if len(zipBytes) == 0 || fileName == "" {
		t.Fatalf("expected non-empty zip archive & filename")
	}

	if _, err := svc.PushToRuntime(ctx, "sc-dashboard", publish.PushRequest{}, "admin"); err == nil {
		t.Fatalf("expected PushToRuntime without nodeIds to fail")
	}
}
