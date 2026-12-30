package publicapi

import (
	"os"
	"path/filepath"
	"strings"

	"github.com/gin-gonic/gin"

	"harns-platform/pkg/twin/apis/response"
)

// ServeFileHandler handles GET/HEAD /api/runtime/v1/files/*filepath.
// Content-addressed `<sha256><ext>` files are read-only and served with immutable browser caching.
func (h *Handler) ServeFileHandler(c *gin.Context) {
	if strings.TrimSpace(h.deps.FileDir) == "" {
		response.WriteError(c, response.ErrNotFound("文件存储未启用"))
		return
	}
	raw := strings.TrimPrefix(strings.TrimSpace(c.Param("filepath")), "/")
	if raw == "" || strings.Contains(raw, "/") || strings.Contains(raw, "\\") || strings.Contains(raw, "..") || strings.HasPrefix(raw, ".") {
		response.WriteError(c, response.ErrNotFound("文件不存在"))
		return
	}
	if filepath.Base(raw) != raw {
		response.WriteError(c, response.ErrNotFound("文件不存在"))
		return
	}

	absDir, err := filepath.Abs(h.deps.FileDir)
	if err != nil {
		response.WriteError(c, response.ErrNotFound("文件不存在"))
		return
	}
	target := filepath.Join(absDir, raw)
	rel, err := filepath.Rel(absDir, target)
	if err != nil || rel != raw {
		response.WriteError(c, response.ErrNotFound("文件不存在"))
		return
	}

	info, err := os.Stat(target)
	if err != nil || info.IsDir() {
		response.WriteError(c, response.ErrNotFound("文件不存在"))
		return
	}

	c.Header("Cache-Control", "public, max-age=31536000, immutable")
	c.Header("X-Content-Type-Options", "nosniff")
	c.File(target)
}
