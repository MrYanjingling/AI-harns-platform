package publishnode

import (
	"context"
	"database/sql"
	"testing"

	_ "modernc.org/sqlite"

	"harns-platform/pkg/twin/apis"
)

func newTestService(t *testing.T) (*Service, *sql.DB) {
	t.Helper()
	db, err := sql.Open("sqlite", ":memory:")
	if err != nil {
		t.Fatalf("open sqlite: %v", err)
	}
	t.Cleanup(func() { _ = db.Close() })
	_, err = db.Exec(`
		CREATE TABLE publish_node (
			id TEXT PRIMARY KEY,
			name TEXT NOT NULL UNIQUE,
			endpoint TEXT NOT NULL,
			runtime_id TEXT NOT NULL UNIQUE,
			secret TEXT NOT NULL,
			status TEXT NOT NULL DEFAULT 'enabled',
			remark TEXT NOT NULL DEFAULT '',
			last_connect_status INTEGER NOT NULL DEFAULT 0,
			last_connect_time DATETIME NULL,
			created_user TEXT NOT NULL DEFAULT '',
			updated_user TEXT NOT NULL DEFAULT '',
			created_time DATETIME NOT NULL,
			updated_time DATETIME NOT NULL
		);
		CREATE TABLE scene (
			id TEXT PRIMARY KEY,
			publish_status INTEGER NOT NULL DEFAULT 0
		);
		CREATE TABLE scene_publish_node (
			scene_id TEXT NOT NULL,
			node_id TEXT NOT NULL,
			node_name TEXT NOT NULL DEFAULT '',
			published_at DATETIME NOT NULL,
			PRIMARY KEY (scene_id, node_id)
		)`)
	if err != nil {
		t.Fatalf("create table: %v", err)
	}
	return NewService(NewSQLStore(db)), db
}

func TestPublishNodeCRUDAndQueries(t *testing.T) {
	svc, db := newTestService(t)
	ctx := context.Background()

	_ = db
	created, err := svc.Create(ctx, CreateRequest{
		Name:      "runtime-1",
		Endpoint:  "http://127.0.0.1:32410/",
		RuntimeID: "rt-1",
		Secret:    "secret-1",
	}, "admin")
	if err != nil {
		t.Fatalf("create: %v", err)
	}
	if created.Endpoint != "http://127.0.0.1:32410" {
		t.Fatalf("unexpected endpoint: %q", created.Endpoint)
	}
	if created.Secret != "secret-1" {
		t.Fatalf("unexpected secret: %q", created.Secret)
	}

	if _, err := svc.Create(ctx, CreateRequest{
		Name: "runtime-2", Endpoint: "http://127.0.0.1:32411", RuntimeID: "rt-2", Secret: "secret-2",
	}, "admin"); err != nil {
		t.Fatalf("create second: %v", err)
	}
	if _, err := svc.Create(ctx, CreateRequest{
		Name: "runtime-1", Endpoint: "http://127.0.0.1:32412", RuntimeID: "rt-3", Secret: "secret-3",
	}, "admin"); err == nil {
		t.Fatalf("expected duplicate name error")
	}

	paged, err := svc.List(ctx, ListQuery{Keyword: "runtime", Status: StatusEnabled})
	if err != nil {
		t.Fatalf("list all: %v", err)
	}
	if len(paged.List) != 2 || paged.Total != 2 {
		t.Fatalf("expected all-mode 2 nodes, got %+v", paged)
	}

	page, err := svc.List(ctx, ListQuery{PageQuery: apis.PageQuery{Page: 1, PageSize: 1}})
	if err != nil || len(page.List) != 1 || page.Total != 2 || page.PageSize != 1 {
		t.Fatalf("expected paged result 1/2, got %+v err=%v", page, err)
	}
	it := created
	name := "runtime-1-edited"
	secret := "secret-updated"
	if _, err := svc.Update(ctx, it.ID, UpdateRequest{Name: &name, Secret: &secret}, "admin"); err != nil {
		t.Fatalf("update: %v", err)
	}
	if err := svc.UpdateStatus(ctx, it.ID, StatusDisabled, "admin"); err != nil {
		t.Fatalf("status: %v", err)
	}
	got, err := svc.GetByID(ctx, it.ID)
	if err != nil {
		t.Fatalf("get: %v", err)
	}
	if got.Name != name || got.Secret != secret || got.Status != StatusDisabled {
		t.Fatalf("unexpected updated node: %+v", got)
	}
	if _, err := db.Exec(`INSERT INTO scene (id, publish_status) VALUES ('scene-1', 1)`); err != nil {
		t.Fatalf("seed scene: %v", err)
	}
	if _, err := db.Exec(`INSERT INTO scene_publish_node (scene_id, node_id, node_name, published_at) VALUES ('scene-1', ?, 'runtime-1-edited', CURRENT_TIMESTAMP)`, it.ID); err != nil {
		t.Fatalf("seed scene publish node: %v", err)
	}
	if err := svc.Delete(ctx, it.ID); err != nil {
		t.Fatalf("delete: %v", err)
	}
	var linkCount, publishStatus int
	if err := db.QueryRow(`SELECT COUNT(1) FROM scene_publish_node WHERE node_id = ?`, it.ID).Scan(&linkCount); err != nil || linkCount != 0 {
		t.Fatalf("expected scene_publish_node cleared, count=%d err=%v", linkCount, err)
	}
	if err := db.QueryRow(`SELECT publish_status FROM scene WHERE id = 'scene-1'`).Scan(&publishStatus); err != nil || publishStatus != 0 {
		t.Fatalf("expected scene publish_status reset to 0, got %d err=%v", publishStatus, err)
	}
	if _, err := svc.GetByID(ctx, it.ID); err == nil {
		t.Fatalf("expected not found after delete")
	}
}
