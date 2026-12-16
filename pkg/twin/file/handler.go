package file

import (
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"fmt"
	"io"
	"mime"
	"mime/multipart"
	"net/http"
	"path"
	"path/filepath"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/oklog/ulid/v2"

	"harns-platform/pkg/twin/apis/response"
)

const (
	// MaxBatchFiles caps the number of files accepted in a single batch-upload request.
	MaxBatchFiles = 50
)

var allowedDirs = map[string]string{
	"assets":   "assets",
	"images":   "assets",
	"textures": "assets",
	"models":   "assets",
	"symbols":  "symbols",
	"scenes":   "scenes",
}

// FileInfo is returned for each uploaded file.
type FileInfo struct {
	FileID       string `json:"fileId"`
	FileName     string `json:"fileName"`
	OriginalName string `json:"originalName"`
	Path         string `json:"path"`
	URL          string `json:"url"`
	SizeBytes    int64  `json:"sizeBytes"`
	SHA256       string `json:"sha256"`
	MimeType     string `json:"mimeType"`
}

// Handler exposes HTTP endpoints for single and batch file upload, download, and deletion.
type Handler struct {
	store ObjectStore
}

func NewHandler(store ObjectStore) *Handler {
	return &Handler{store: store}
}

// UploadHandler handles POST /api/v1/files/upload (single file, field "file").
func (h *Handler) UploadHandler(c *gin.Context) {
	fh, err := c.FormFile("file")
	if err != nil {
		response.WriteError(c, response.ErrBadRequest("请上传文件（字段名 file）"))
		return
	}
	dir := resolveUploadDir(c.PostForm("type"))
	info, err := h.saveFileHeader(c, fh, dir)
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, info)
}

// BatchUploadHandler handles POST /api/v1/files/batch-upload (multi-file array, field "files").
func (h *Handler) BatchUploadHandler(c *gin.Context) {
	form, err := c.MultipartForm()
	if err != nil {
		response.WriteError(c, response.ErrBadRequest("无效的 multipart/form-data 请求"))
		return
	}
	headers := form.File["files"]
	if len(headers) == 0 {
		headers = form.File["file"]
	}
	if len(headers) == 0 {
		response.WriteError(c, response.ErrBadRequest("请至少上传一个文件（字段名 files）"))
		return
	}
	if len(headers) > MaxBatchFiles {
		response.WriteError(c, response.ErrBadRequest(fmt.Sprintf("单次最多上传 %d 个文件", MaxBatchFiles)))
		return
	}

	dir := resolveUploadDir(c.PostForm("type"))
	results := make([]FileInfo, 0, len(headers))
	for _, fh := range headers {
		info, saveErr := h.saveFileHeader(c, fh, dir)
		if saveErr != nil {
			// Roll back already-uploaded files in this batch to avoid orphans.
			for _, uploaded := range results {
				_ = h.store.Delete(c.Request.Context(), uploaded.Path)
			}
			response.WriteError(c, saveErr)
			return
		}
		results = append(results, info)
	}
	response.WriteOK(c, gin.H{"files": results})
}

// DownloadHandler handles GET /api/v1/files/*filepath.
func (h *Handler) DownloadHandler(c *gin.Context) {
	objectKey, ok := sanitizeObjectKey(c.Param("filepath"))
	if !ok {
		response.WriteError(c, response.ErrBadRequest("非法文件路径"))
		return
	}
	rc, contentType, size, err := h.store.Get(c.Request.Context(), objectKey)
	if err != nil {
		if errors.Is(err, ErrNotFound) {
			response.WriteError(c, response.ErrNotFound("文件不存在"))
			return
		}
		response.WriteError(c, response.ErrInternal("读取文件失败"))
		return
	}
	defer func() { _ = rc.Close() }()

	if contentType == "" {
		contentType = mime.TypeByExtension(strings.ToLower(filepath.Ext(objectKey)))
	}
	if contentType == "" {
		contentType = "application/octet-stream"
	}
	c.Header("Cache-Control", "public, max-age=31536000, immutable")
	c.DataFromReader(http.StatusOK, size, contentType, rc, nil)
}

// DeleteHandler handles DELETE /api/v1/files/*filepath.
func (h *Handler) DeleteHandler(c *gin.Context) {
	objectKey, ok := sanitizeObjectKey(c.Param("filepath"))
	if !ok {
		response.WriteError(c, response.ErrBadRequest("非法文件路径"))
		return
	}
	if err := h.store.Delete(c.Request.Context(), objectKey); err != nil {
		response.WriteError(c, response.ErrInternal("删除文件失败"))
		return
	}
	response.WriteOK(c, gin.H{"ok": true})
}

func (h *Handler) saveFileHeader(c *gin.Context, fh *multipart.FileHeader, dir string) (FileInfo, error) {
	src, err := fh.Open()
	if err != nil {
		return FileInfo{}, response.ErrBadRequest("无法读取上传文件")
	}
	defer func() { _ = src.Close() }()

	data, err := io.ReadAll(src)
	if err != nil {
		return FileInfo{}, response.ErrInternal("读取文件内容失败")
	}
	if len(data) == 0 {
		return FileInfo{}, response.ErrBadRequest("不允许上传空文件")
	}

	ext := sanitizeExt(filepath.Ext(fh.Filename))
	fileID := ulid.MustNew(ulid.Timestamp(time.Now().UTC()), rand.Reader).String()
	fileName := fileID + ext
	objectKey := dir + "/" + fileName

	mimeType := detectMimeType(fh.Header.Get("Content-Type"), ext, data)
	sum := sha256.Sum256(data)
	shaHex := hex.EncodeToString(sum[:])

	if err := h.store.Put(c.Request.Context(), objectKey, data, mimeType); err != nil {
		return FileInfo{}, response.ErrInternal("文件保存失败: " + err.Error())
	}

	return FileInfo{
		FileID:       fileID,
		FileName:     fileName,
		OriginalName: filepath.Base(fh.Filename),
		Path:         objectKey,
		URL:          "/api/v1/files/" + objectKey,
		SizeBytes:    int64(len(data)),
		SHA256:       shaHex,
		MimeType:     mimeType,
	}, nil
}

func resolveUploadDir(rawType string) string {
	key := strings.ToLower(strings.TrimSpace(rawType))
	if dir, ok := allowedDirs[key]; ok {
		return dir
	}
	return "assets"
}

func sanitizeObjectKey(raw string) (string, bool) {
	trimmed := strings.TrimPrefix(raw, "/")
	if trimmed == "" || strings.Contains(trimmed, "..") || strings.Contains(trimmed, "\\") {
		return "", false
	}
	cleaned := strings.TrimPrefix(path.Clean("/"+trimmed), "/")
	parts := strings.SplitN(cleaned, "/", 2)
	if len(parts) != 2 || parts[1] == "" {
		return "", false
	}
	switch parts[0] {
	case "assets", "symbols", "scenes":
		return cleaned, true
	default:
		return "", false
	}
}

func sanitizeExt(rawExt string) string {
	ext := strings.ToLower(strings.TrimSpace(rawExt))
	if len(ext) == 0 || len(ext) > 16 || !strings.HasPrefix(ext, ".") {
		return ""
	}
	for _, r := range ext[1:] {
		if !((r >= 'a' && r <= 'z') || (r >= '0' && r <= '9')) {
			return ""
		}
	}
	return ext
}

func detectMimeType(headerCT, ext string, data []byte) string {
	if ext != "" {
		if byExt := mime.TypeByExtension(ext); byExt != "" {
			return byExt
		}
	}
	if ct := strings.TrimSpace(headerCT); ct != "" && ct != "application/octet-stream" {
		return ct
	}
	return http.DetectContentType(data)
}
