package file

import (
	"bytes"
	"encoding/json"
	"mime/multipart"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/gin-gonic/gin"

	"harns-platform/pkg/twin/apis/response"
)

func setupTestRouter(t *testing.T) *gin.Engine {
	t.Helper()
	gin.SetMode(gin.TestMode)
	store := NewLocalStore(t.TempDir())
	h := NewHandler(store)

	r := gin.New()
	g := r.Group("/api/v1/files")
	g.POST("/upload", h.UploadHandler)
	g.POST("/batch-upload", h.BatchUploadHandler)
	g.GET("/*filepath", h.DownloadHandler)
	g.DELETE("/*filepath", h.DeleteHandler)
	return r
}

func TestSingleUploadDownloadDelete(t *testing.T) {
	r := setupTestRouter(t)

	var body bytes.Buffer
	w := multipart.NewWriter(&body)
	fw, err := w.CreateFormFile("file", "pump.png")
	if err != nil {
		t.Fatalf("create form file: %v", err)
	}
	payload := []byte("\x89PNG\r\n\x1a\npump-image-data")
	if _, err := fw.Write(payload); err != nil {
		t.Fatalf("write payload: %v", err)
	}
	_ = w.Close()

	req := httptest.NewRequest(http.MethodPost, "/api/v1/files/upload", &body)
	req.Header.Set("Content-Type", w.FormDataContentType())
	rec := httptest.NewRecorder()
	r.ServeHTTP(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d: %s", rec.Code, rec.Body.String())
	}
	var env struct {
		Code int      `json:"code"`
		Data FileInfo `json:"data"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &env); err != nil {
		t.Fatalf("decode response: %v", err)
	}
	if env.Code != response.SuccessCode {
		t.Fatalf("expected code %d, got %d", response.SuccessCode, env.Code)
	}
	if !strings.HasPrefix(env.Data.Path, "files/") || !strings.HasSuffix(env.Data.Path, ".png") {
		t.Fatalf("unexpected path: %q", env.Data.Path)
	}
	if env.Data.URL != "/api/v1/files/"+env.Data.Path {
		t.Fatalf("unexpected url: %q", env.Data.URL)
	}
	if env.Data.OriginalName != "pump.png" || env.Data.SizeBytes != int64(len(payload)) {
		t.Fatalf("unexpected file info: %+v", env.Data)
	}

	// Download and verify exact plaintext bytes.
	getReq := httptest.NewRequest(http.MethodGet, env.Data.URL, nil)
	getRec := httptest.NewRecorder()
	r.ServeHTTP(getRec, getReq)
	if getRec.Code != http.StatusOK {
		t.Fatalf("download expected 200, got %d", getRec.Code)
	}
	if !bytes.Equal(getRec.Body.Bytes(), payload) {
		t.Fatalf("downloaded bytes mismatch")
	}

	// Delete and verify subsequent 404.
	delReq := httptest.NewRequest(http.MethodDelete, env.Data.URL, nil)
	delRec := httptest.NewRecorder()
	r.ServeHTTP(delRec, delReq)
	if delRec.Code != http.StatusOK {
		t.Fatalf("delete expected 200, got %d", delRec.Code)
	}

	getRec2 := httptest.NewRecorder()
	r.ServeHTTP(getRec2, httptest.NewRequest(http.MethodGet, env.Data.URL, nil))
	if getRec2.Code != http.StatusNotFound {
		t.Fatalf("expected 404 after delete, got %d", getRec2.Code)
	}
}

func TestBatchUploadPreservesOrder(t *testing.T) {
	r := setupTestRouter(t)

	var body bytes.Buffer
	w := multipart.NewWriter(&body)
	names := []string{"frame_1.png", "frame_2.png", "frame_3.png"}
	for _, name := range names {
		fw, err := w.CreateFormFile("files", name)
		if err != nil {
			t.Fatalf("create form file %s: %v", name, err)
		}
		if _, err := fw.Write([]byte("img-" + name)); err != nil {
			t.Fatalf("write %s: %v", name, err)
		}
	}
	_ = w.WriteField("type", "assets")
	_ = w.Close()

	req := httptest.NewRequest(http.MethodPost, "/api/v1/files/batch-upload", &body)
	req.Header.Set("Content-Type", w.FormDataContentType())
	rec := httptest.NewRecorder()
	r.ServeHTTP(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d: %s", rec.Code, rec.Body.String())
	}
	var env struct {
		Code int `json:"code"`
		Data struct {
			Files []FileInfo `json:"files"`
		} `json:"data"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &env); err != nil {
		t.Fatalf("decode response: %v", err)
	}
	if len(env.Data.Files) != len(names) {
		t.Fatalf("expected %d files, got %d", len(names), len(env.Data.Files))
	}
	for i, wantName := range names {
		got := env.Data.Files[i]
		if got.OriginalName != wantName {
			t.Fatalf("index %d: expected %q, got %q", i, wantName, got.OriginalName)
		}
		if !strings.HasPrefix(got.Path, "files/") {
			t.Fatalf("index %d: expected files/ prefix, got %q", i, got.Path)
		}
	}
}

func TestRejectsTraversalAndEmptyUpload(t *testing.T) {
	r := setupTestRouter(t)

	// Path traversal / invalid prefix.
	rec := httptest.NewRecorder()
	r.ServeHTTP(rec, httptest.NewRequest(http.MethodGet, "/api/v1/files/etc/passwd", nil))
	if rec.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 for invalid prefix, got %d", rec.Code)
	}

	// Empty batch upload.
	var body bytes.Buffer
	w := multipart.NewWriter(&body)
	_ = w.Close()
	req := httptest.NewRequest(http.MethodPost, "/api/v1/files/batch-upload", &body)
	req.Header.Set("Content-Type", w.FormDataContentType())
	rec2 := httptest.NewRecorder()
	r.ServeHTTP(rec2, req)
	if rec2.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 for empty batch, got %d", rec2.Code)
	}
}

func TestUploadCategories(t *testing.T) {
	cases := []struct {
		name       string
		uploadType string
		wantDir    string
	}{
		{name: "icon", uploadType: "icon", wantDir: "symbols"},
		{name: "legacy symbols", uploadType: "symbols", wantDir: "symbols"},
		{name: "image", uploadType: "image", wantDir: "images"},
		{name: "legacy images", uploadType: "images", wantDir: "images"},
		{name: "resource", uploadType: "resource", wantDir: "files"},
		{name: "legacy assets", uploadType: "assets", wantDir: "files"},
		{name: "default", uploadType: "", wantDir: "files"},
		{name: "scene", uploadType: "scene", wantDir: "scenes"},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			r := setupTestRouter(t)
			var body bytes.Buffer
			w := multipart.NewWriter(&body)
			fw, err := w.CreateFormFile("file", tc.name+".png")
			if err != nil {
				t.Fatalf("create form file: %v", err)
			}
			if _, err := fw.Write([]byte("category-test")); err != nil {
				t.Fatalf("write payload: %v", err)
			}
			if tc.uploadType != "" {
				_ = w.WriteField("type", tc.uploadType)
			}
			_ = w.Close()

			req := httptest.NewRequest(http.MethodPost, "/api/v1/files/upload", &body)
			req.Header.Set("Content-Type", w.FormDataContentType())
			rec := httptest.NewRecorder()
			r.ServeHTTP(rec, req)
			if rec.Code != http.StatusOK {
				t.Fatalf("expected 200, got %d: %s", rec.Code, rec.Body.String())
			}

			var env struct {
				Code int      `json:"code"`
				Data FileInfo `json:"data"`
			}
			if err := json.Unmarshal(rec.Body.Bytes(), &env); err != nil {
				t.Fatalf("decode response: %v", err)
			}
			if !strings.HasPrefix(env.Data.Path, tc.wantDir+"/") {
				t.Fatalf("expected %s/ prefix, got %q", tc.wantDir, env.Data.Path)
			}
			if env.Data.URL != "/api/v1/files/"+env.Data.Path {
				t.Fatalf("unexpected url: %q", env.Data.URL)
			}

			getRec := httptest.NewRecorder()
			r.ServeHTTP(getRec, httptest.NewRequest(http.MethodGet, env.Data.URL, nil))
			if getRec.Code != http.StatusOK {
				t.Fatalf("download expected 200, got %d", getRec.Code)
			}
		})
	}
}
