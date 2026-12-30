package importer

import (
	"context"
	"encoding/json"
	"strings"
	"testing"
	"time"

	"harns-platform/pkg/twin/bundle"
)

func TestImportRejectsLowerEntrySceneVersion(t *testing.T) {
	imp, _, rtCache, _ := setupTestImporter(t)
	ctx := context.Background()
	now := time.Now().UTC()

	makeBundle := func(version string, updatedAt time.Time) *bundle.ParsedBundle {
		return &bundle.ParsedBundle{
			Manifest: bundle.Manifest{
				FormatVersion:        bundle.FormatVersion,
				PackageID:            "pkg-" + strings.ReplaceAll(version, ".", "-"),
				ReleaseVersion:       version,
				IncludeRelatedScenes: false,
				EntrySceneID:         "scene-ver",
			},
			Scenes: []*bundle.BundleSceneUnit{{
				ID:        "scene-ver",
				Name:      "版本场景",
				Category:  "scene2d",
				Mode:      "2d",
				UpdatedAt: updatedAt,
				Scene:     json.RawMessage(`{"nodes":[]}`),
			}},
		}
	}

	if _, err := imp.ImportParsed(ctx, makeBundle("v1.0.0", now), ImportOptions{Operator: "admin"}); err != nil {
		t.Fatalf("initial import failed: %v", err)
	}
	// Equal version re-import is allowed.
	if _, err := imp.ImportParsed(ctx, makeBundle("v1.0.0", now.Add(time.Minute)), ImportOptions{Operator: "admin"}); err != nil {
		t.Fatalf("same version re-import should succeed: %v", err)
	}
	// Higher version is allowed.
	if _, err := imp.ImportParsed(ctx, makeBundle("v1.2.0", now.Add(2*time.Minute)), ImportOptions{Operator: "admin"}); err != nil {
		t.Fatalf("higher version import should succeed: %v", err)
	}
	// Lower version must fail with a clear message and leave scene unchanged.
	if _, err := imp.ImportParsed(ctx, makeBundle("v1.1.0", now.Add(3*time.Minute)), ImportOptions{Operator: "admin"}); err == nil {
		t.Fatalf("expected lower version import to fail")
	} else if !strings.Contains(err.Error(), "禁止降级导入") {
		t.Fatalf("unexpected lower version error: %v", err)
	}
	sc := rtCache.GetScene("scene-ver")
	if sc == nil || sc.ReleaseVersion != "v1.2.0" {
		t.Fatalf("scene version should remain v1.2.0, got %+v", sc)
	}
}
