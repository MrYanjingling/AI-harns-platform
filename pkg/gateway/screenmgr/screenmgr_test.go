package screenmgr

import (
	"context"
	"testing"

	_ "modernc.org/sqlite"

	"harns-platform/pkg/gateway/sqlite"
)

func TestScreenLifecycleAndEnableGate(t *testing.T) {
	ctx := context.Background()
	db, err := sqlite.Open(":memory:")
	if err != nil {
		t.Fatalf("open sqlite: %v", err)
	}
	defer db.Close()
	store := NewStore(db)
	if err := store.Initialize(ctx); err != nil {
		t.Fatalf("initialize store: %v", err)
	}
	svc := NewService(store)

	settings, err := svc.GetSettings(ctx)
	if err != nil || settings.Enabled {
		t.Fatalf("expected disabled default settings, got %+v err=%v", settings, err)
	}
	if _, err := svc.Create(ctx, SaveRequest{NameZh: "首页", NameEn: "Home", URL: "https://runtime.example.com/runtime/abc"}); err == nil {
		t.Fatal("expected create to fail while feature is disabled")
	}
	if err := svc.Delete(ctx, "missing"); err == nil {
		t.Fatal("expected delete to fail while feature is disabled")
	}

	if _, err := svc.UpdateSettings(ctx, true); err != nil {
		t.Fatalf("enable feature: %v", err)
	}
	if _, err := svc.Create(ctx, SaveRequest{NameZh: "首页", NameEn: "Home", URL: "javascript:alert(1)"}); err == nil {
		t.Fatal("expected invalid URL to be rejected")
	}
	created, err := svc.Create(ctx, SaveRequest{NameZh: "首页", NameEn: "Home", URL: "https://runtime.example.com/runtime/abc"})
	if err != nil {
		t.Fatalf("create screen: %v", err)
	}
	if created.ID == "" || created.NameZh != "首页" || created.NameEn != "Home" {
		t.Fatalf("unexpected created screen: %+v", created)
	}

	public, err := svc.GetPublic(ctx, created.ID)
	if err != nil || public.URL != created.URL || public.NameEn != "Home" {
		t.Fatalf("unexpected public screen: %+v err=%v", public, err)
	}

	updated, err := svc.Update(ctx, created.ID, SaveRequest{NameZh: "总览", NameEn: "Overview", URL: "http://127.0.0.1:32410/runtime/def"})
	if err != nil || updated.NameZh != "总览" || updated.URL != "http://127.0.0.1:32410/runtime/def" {
		t.Fatalf("update screen failed: %+v err=%v", updated, err)
	}
	page, err := svc.List(ctx, ListQuery{Keyword: "总览"})
	if err != nil || page.Total != 1 || len(page.List) != 1 {
		t.Fatalf("list screens failed: %+v err=%v", page, err)
	}
	if err := svc.Delete(ctx, created.ID); err != nil {
		t.Fatalf("delete screen: %v", err)
	}
	if _, err := svc.UpdateSettings(ctx, false); err != nil {
		t.Fatalf("disable feature: %v", err)
	}
	if _, err := svc.GetPublic(ctx, created.ID); err == nil {
		t.Fatal("expected public lookup to fail while feature is disabled")
	}
	if _, err := svc.GetSettings(ctx); err != nil {
		t.Fatalf("get settings after disable: %v", err)
	}
	// Ensure the screen table is named exactly `screen`.
	var count int
	if err := db.QueryRowContext(ctx, `SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name='screen'`).Scan(&count); err != nil || count != 1 {
		t.Fatalf("expected screen table to exist, count=%d err=%v", count, err)
	}
}
