package resource

import (
	"bytes"
	"context"
	"encoding/json"
	"mime/multipart"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/gin-gonic/gin"

	"harns-platform/pkg/twin/apis"
	"harns-platform/pkg/twin/apis/response"
	"harns-platform/pkg/twin/file"
)

type memStore struct {
	categories map[string]*Category
	assets     map[string]*Asset
}

func newMemStore() *memStore {
	return &memStore{
		categories: make(map[string]*Category),
		assets:     make(map[string]*Asset),
	}
}

func (m *memStore) ListCategories(_ context.Context, q CategoryListQuery) ([]*Category, int64, error) {
	items := make([]*Category, 0, len(m.categories))
	for _, c := range m.categories {
		if q.Keyword == "" || strings.Contains(c.Name, q.Keyword) {
			cp := *c
			items = append(items, &cp)
		}
	}
	total := int64(len(items))
	if !q.IsAll() {
		start := q.Offset()
		if start >= len(items) {
			return []*Category{}, total, nil
		}
		end := start + q.Limit()
		if end > len(items) {
			end = len(items)
		}
		items = items[start:end]
	}
	return items, total, nil
}

func (m *memStore) GetCategoryByID(_ context.Context, id string) (*Category, error) {
	c, ok := m.categories[id]
	if !ok {
		return nil, response.ErrNotFound("分类不存在")
	}
	cp := *c
	return &cp, nil
}

func (m *memStore) CreateCategory(_ context.Context, cat *Category) error {
	for _, existing := range m.categories {
		if existing.Name == cat.Name {
			return response.ErrConflict("分类名称已存在")
		}
	}
	cp := *cat
	m.categories[cat.ID] = &cp
	return nil
}

func (m *memStore) UpdateCategory(_ context.Context, cat *Category) error {
	if _, ok := m.categories[cat.ID]; !ok {
		return response.ErrNotFound("分类不存在")
	}
	cp := *cat
	m.categories[cat.ID] = &cp
	return nil
}

func (m *memStore) DeleteCategory(_ context.Context, id string) error {
	if _, ok := m.categories[id]; !ok {
		return response.ErrNotFound("分类不存在")
	}
	delete(m.categories, id)
	return nil
}

func (m *memStore) CountAssetsByCategory(_ context.Context, categoryID string) (int64, error) {
	var n int64
	for _, a := range m.assets {
		if a.CategoryID == categoryID {
			n++
		}
	}
	return n, nil
}

func (m *memStore) ListAssets(_ context.Context, q AssetListQuery) ([]*Asset, int64, error) {
	items := make([]*Asset, 0)
	for _, a := range m.assets {
		if q.Kind != "" && a.Kind != q.Kind {
			continue
		}
		if q.CategoryID != "" && a.CategoryID != q.CategoryID {
			continue
		}
		if q.Keyword != "" && !strings.Contains(a.Name, q.Keyword) {
			continue
		}
		cp := *a
		populateAssetURLs(&cp)
		items = append(items, &cp)
	}
	total := int64(len(items))
	if !q.IsAll() {
		start := q.Offset()
		if start >= len(items) {
			return []*Asset{}, total, nil
		}
		end := start + q.Limit()
		if end > len(items) {
			end = len(items)
		}
		items = items[start:end]
	}
	return items, total, nil
}

func (m *memStore) GetAssetByID(_ context.Context, id string) (*Asset, error) {
	a, ok := m.assets[id]
	if !ok {
		return nil, response.ErrNotFound("资源不存在")
	}
	cp := *a
	populateAssetURLs(&cp)
	return &cp, nil
}

func (m *memStore) CreateAsset(_ context.Context, a *Asset) error {
	cp := *a
	m.assets[a.ID] = &cp
	return nil
}

func (m *memStore) UpdateAsset(_ context.Context, a *Asset) error {
	if _, ok := m.assets[a.ID]; !ok {
		return response.ErrNotFound("资源不存在")
	}
	cp := *a
	m.assets[a.ID] = &cp
	return nil
}

func (m *memStore) DeleteAsset(_ context.Context, id string) error {
	if _, ok := m.assets[id]; !ok {
		return response.ErrNotFound("资源不存在")
	}
	delete(m.assets, id)
	return nil
}

func setupResourceRouter(t *testing.T) *gin.Engine {
	t.Helper()
	gin.SetMode(gin.TestMode)
	svc := NewService(newMemStore(), file.NewLocalStore(t.TempDir()))

	r := gin.New()
	cats := r.Group("/api/v1/categories")
	cats.GET("", svc.ListCategoriesHandler)
	cats.GET("/:id", svc.GetCategoryHandler)
	cats.POST("", svc.CreateCategoryHandler)
	cats.PUT("/:id", svc.UpdateCategoryHandler)
	cats.DELETE("/:id", svc.DeleteCategoryHandler)

	res := r.Group("/api/v1/resources")
	res.GET("", svc.ListAssetsHandler)
	res.GET("/:id", svc.GetAssetHandler)
	res.POST("", svc.CreateAssetHandler)
	res.PUT("/:id", svc.UpdateAssetHandler)
	res.PUT("/:id/save", svc.SaveAssetHandler)
	res.POST("/:id/duplicate", svc.DuplicateAssetHandler)
	res.DELETE("/:id", svc.DeleteAssetHandler)
	return r
}

func TestCategoryAndResourceLifecycle(t *testing.T) {
	r := setupResourceRouter(t)

	// 1. Create category
	catReq := httptest.NewRequest(http.MethodPost, "/api/v1/categories", strings.NewReader(`{"name":"暖通设备","description":"空调与水泵类图标"}`))
	catReq.Header.Set("Content-Type", "application/json")
	catRec := httptest.NewRecorder()
	r.ServeHTTP(catRec, catReq)
	if catRec.Code != http.StatusOK {
		t.Fatalf("create category failed: %d %s", catRec.Code, catRec.Body.String())
	}
	var catEnv struct {
		Code int      `json:"code"`
		Data Category `json:"data"`
	}
	if err := json.Unmarshal(catRec.Body.Bytes(), &catEnv); err != nil {
		t.Fatalf("decode category: %v", err)
	}
	catID := catEnv.Data.ID

	// 2. Create asset bound to categoryId
	createBody := `{"kind":"symbol","name":"变频循环泵","categoryId":"` + catID + `","description":"2D 循环泵图标"}`
	req := httptest.NewRequest(http.MethodPost, "/api/v1/resources", strings.NewReader(createBody))
	req.Header.Set("Content-Type", "application/json")
	rec := httptest.NewRecorder()
	r.ServeHTTP(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("create asset failed: %d %s", rec.Code, rec.Body.String())
	}
	var assetEnv struct {
		Code int   `json:"code"`
		Data Asset `json:"data"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &assetEnv); err != nil {
		t.Fatalf("decode asset: %v", err)
	}
	assetID := assetEnv.Data.ID
	if assetEnv.Data.CategoryName != "暖通设备" {
		t.Fatalf("expected categoryName=暖通设备, got %q", assetEnv.Data.CategoryName)
	}

	// 3. Deleting category while referenced must return 409
	delCatRec := httptest.NewRecorder()
	r.ServeHTTP(delCatRec, httptest.NewRequest(http.MethodDelete, "/api/v1/categories/"+catID, nil))
	if delCatRec.Code != http.StatusConflict {
		t.Fatalf("expected 409 deleting referenced category, got %d", delCatRec.Code)
	}

	// 4. Multipart save design (.json + .png thumbnail)
	var mp bytes.Buffer
	w := multipart.NewWriter(&mp)
	docFW, _ := w.CreateFormFile("file", "pump.json")
	_, _ = docFW.Write([]byte(`{"width":120,"height":120,"nodes2d":[{"id":"n1","type":"circle"}]}`))
	iconFW, _ := w.CreateFormFile("icon", "pump.png")
	_, _ = iconFW.Write([]byte("\x89PNG\r\n\x1a\nthumb"))
	_ = w.WriteField("stateCount", "3")
	_ = w.WriteField("dataBindingCount", "5")
	_ = w.WriteField("animBindingCount", "1")
	_ = w.WriteField("tags", `["暖通","泵"]`)
	_ = w.Close()

	saveReq := httptest.NewRequest(http.MethodPut, "/api/v1/resources/"+assetID+"/save", &mp)
	saveReq.Header.Set("Content-Type", w.FormDataContentType())
	saveRec := httptest.NewRecorder()
	r.ServeHTTP(saveRec, saveReq)
	if saveRec.Code != http.StatusOK {
		t.Fatalf("save design failed: %d %s", saveRec.Code, saveRec.Body.String())
	}

	// 5. Get asset detail returns meta + saved JSON content
	detRec := httptest.NewRecorder()
	r.ServeHTTP(detRec, httptest.NewRequest(http.MethodGet, "/api/v1/resources/"+assetID, nil))
	if detRec.Code != http.StatusOK {
		t.Fatalf("get detail failed: %d", detRec.Code)
	}
	var detEnv struct {
		Code int         `json:"code"`
		Data AssetDetail `json:"data"`
	}
	if err := json.Unmarshal(detRec.Body.Bytes(), &detEnv); err != nil {
		t.Fatalf("decode detail: %v", err)
	}
	if detEnv.Data.Meta.StateCount != 3 || detEnv.Data.Meta.ThumbnailFileID == "" || len(detEnv.Data.Content) == 0 {
		t.Fatalf("unexpected detail: %+v", detEnv.Data)
	}

	// 6. List assets with pagination envelope { items, total, page, pageSize }
	listRec := httptest.NewRecorder()
	r.ServeHTTP(listRec, httptest.NewRequest(http.MethodGet, "/api/v1/resources?kind=symbol&page=1&pageSize=10", nil))
	if listRec.Code != http.StatusOK {
		t.Fatalf("list failed: %d", listRec.Code)
	}
	var listEnv struct {
		Code int                     `json:"code"`
		Data apis.PageResult[*Asset] `json:"data"`
	}
	if err := json.Unmarshal(listRec.Body.Bytes(), &listEnv); err != nil {
		t.Fatalf("decode list: %v", err)
	}
	if listEnv.Data.Total != 1 || listEnv.Data.Page != 1 || listEnv.Data.PageSize != 10 {
		t.Fatalf("unexpected page result: %+v", listEnv.Data)
	}

	// 6b. List assets without page/pageSize returns full list (all-mode, >10 items not truncated)
	extraIDs := make([]string, 0, 12)
	for i := 0; i < 12; i++ {
		createExtraBody, _ := json.Marshal(CreateAssetRequest{
			Kind:       "symbol",
			Name:       "extra",
			CategoryID: catID,
			CanvasMode: "2d",
		})
		extraRec := httptest.NewRecorder()
		extraReq := httptest.NewRequest(http.MethodPost, "/api/v1/resources", bytes.NewReader(createExtraBody))
		extraReq.Header.Set("Content-Type", "application/json")
		r.ServeHTTP(extraRec, extraReq)
		if extraRec.Code != http.StatusOK {
			t.Fatalf("create extra asset failed: %d", extraRec.Code)
		}
		var extraEnv struct {
			Data Asset `json:"data"`
		}
		if err := json.Unmarshal(extraRec.Body.Bytes(), &extraEnv); err != nil {
			t.Fatalf("decode extra asset: %v", err)
		}
		extraIDs = append(extraIDs, extraEnv.Data.ID)
	}
	allRec := httptest.NewRecorder()
	r.ServeHTTP(allRec, httptest.NewRequest(http.MethodGet, "/api/v1/resources?kind=symbol", nil))
	if allRec.Code != http.StatusOK {
		t.Fatalf("unpaged list failed: %d", allRec.Code)
	}
	var allEnv struct {
		Code int                     `json:"code"`
		Data apis.PageResult[*Asset] `json:"data"`
	}
	if err := json.Unmarshal(allRec.Body.Bytes(), &allEnv); err != nil {
		t.Fatalf("decode unpaged list: %v", err)
	}
	if allEnv.Data.Total != 13 || allEnv.Data.Page != 1 || allEnv.Data.PageSize != 13 || len(allEnv.Data.List) != 13 {
		t.Fatalf("unexpected unpaged result: %+v", allEnv.Data)
	}
	for _, id := range extraIDs {
		delExtraRec := httptest.NewRecorder()
		r.ServeHTTP(delExtraRec, httptest.NewRequest(http.MethodDelete, "/api/v1/resources/"+id, nil))
		if delExtraRec.Code != http.StatusOK {
			t.Fatalf("delete extra asset failed: %d", delExtraRec.Code)
		}
	}

	// 7. Soft delete asset, then delete category succeeds
	delAssetRec := httptest.NewRecorder()
	r.ServeHTTP(delAssetRec, httptest.NewRequest(http.MethodDelete, "/api/v1/resources/"+assetID, nil))
	if delAssetRec.Code != http.StatusOK {
		t.Fatalf("delete asset failed: %d", delAssetRec.Code)
	}

	delCatRec2 := httptest.NewRecorder()
	r.ServeHTTP(delCatRec2, httptest.NewRequest(http.MethodDelete, "/api/v1/categories/"+catID, nil))
	if delCatRec2.Code != http.StatusOK {
		t.Fatalf("delete category after asset removal failed: %d", delCatRec2.Code)
	}
}
