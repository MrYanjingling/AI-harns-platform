package resourcefile

import (
	"context"
	"strings"
	"testing"

	"harns-platform/pkg/twin/apis/response"
	"harns-platform/pkg/twin/file"
)

type memFileStore struct {
	items map[string]*FileAsset
}

func newMemFileStore() *memFileStore {
	return &memFileStore{items: make(map[string]*FileAsset)}
}

func (m *memFileStore) List(_ context.Context, q FileListQuery) ([]*FileAsset, int64, error) {
	items := make([]*FileAsset, 0)
	for _, item := range m.items {
		if q.Keyword != "" && !strings.Contains(item.Name, q.Keyword) && !strings.Contains(item.FileName, q.Keyword) {
			continue
		}
		if q.FileType != "" && item.FileType != NormalizeFileType(q.FileType) {
			continue
		}
		cp := *item
		items = append(items, &cp)
	}
	total := int64(len(items))
	if q.IsAll() {
		return items, total, nil
	}
	start := q.Offset()
	if start >= len(items) {
		return []*FileAsset{}, total, nil
	}
	end := start + q.Limit()
	if end > len(items) {
		end = len(items)
	}
	return items[start:end], total, nil
}

func (m *memFileStore) GetByID(_ context.Context, id string) (*FileAsset, error) {
	item, ok := m.items[id]
	if !ok {
		return nil, response.ErrNotFound("文件不存在")
	}
	cp := *item
	return &cp, nil
}

func (m *memFileStore) Create(_ context.Context, item *FileAsset) error {
	cp := *item
	m.items[item.ID] = &cp
	return nil
}

func (m *memFileStore) Update(_ context.Context, item *FileAsset) error {
	if _, ok := m.items[item.ID]; !ok {
		return response.ErrNotFound("文件不存在")
	}
	cp := *item
	m.items[item.ID] = &cp
	return nil
}

func (m *memFileStore) Delete(_ context.Context, id string) error {
	if _, ok := m.items[id]; !ok {
		return response.ErrNotFound("文件不存在")
	}
	delete(m.items, id)
	return nil
}

func TestFileLibraryCRUDAndBatchDelete(t *testing.T) {
	ctx := context.Background()
	objStore := file.NewLocalStore(t.TempDir())
	if err := objStore.Put(ctx, "files/a.pdf", []byte("pdf"), "application/pdf"); err != nil {
		t.Fatalf("put object: %v", err)
	}
	store := newMemFileStore()
	svc := NewService(store, objStore)

	created, err := svc.Create(ctx, CreateFileRequest{
		Name:     "设备手册",
		FileName: "manual.pdf",
		FilePath: "files/a.pdf",
		FileSize: 3,
		MimeType: "application/pdf",
	}, "admin")
	if err != nil {
		t.Fatalf("create file: %v", err)
	}
	if created.FileType != FileTypePDF || created.Postfix != "pdf" || created.FileURL == "" {
		t.Fatalf("unexpected created file: %+v", created)
	}

	page, err := svc.List(ctx, FileListQuery{Keyword: "manual", FileType: FileTypePDF})
	if err != nil {
		t.Fatalf("list files: %v", err)
	}
	if page.Total != 1 || len(page.List) != 1 {
		t.Fatalf("unexpected list: %+v", page)
	}

	updated, err := svc.Update(ctx, created.ID, UpdateFileRequest{
		Name:        "新手册",
		Description: "说明",
		FileType:    FileTypeArchive,
	}, "admin")
	if err != nil {
		t.Fatalf("update file: %v", err)
	}
	if updated.Name != "新手册" || updated.FileType != FileTypeArchive {
		t.Fatalf("unexpected updated file: %+v", updated)
	}

	if _, err := svc.Create(ctx, CreateFileRequest{
		FileName: "bad.png",
		FilePath: "images/bad.png",
		FileSize: 1,
	}, "admin"); err == nil {
		t.Fatal("expected invalid file path to fail")
	}

	res, err := svc.BatchDelete(ctx, []string{created.ID, created.ID, "missing"})
	if err != nil {
		t.Fatalf("batch delete: %v", err)
	}
	if len(res.SucceededIDs) != 1 || len(res.Failed) != 1 {
		t.Fatalf("unexpected batch delete result: %+v", res)
	}
	if rc, _, _, err := objStore.Get(ctx, "files/a.pdf"); err == nil {
		_ = rc.Close()
		t.Fatal("expected object to be deleted")
	}
	if _, err := svc.BatchDelete(ctx, []string{"", "  "}); err == nil {
		t.Fatal("expected empty batch delete to fail")
	}
}
