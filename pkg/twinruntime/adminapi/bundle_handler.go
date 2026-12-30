package adminapi

import (
	"bytes"
	"io"
	"strings"

	"github.com/gin-gonic/gin"

	"harns-platform/pkg/twin/apis/response"
	"harns-platform/pkg/twinruntime/importer"
)

// ImportBundleHandler handles POST /api/v1/bundles/import.
// Supports both multipart/form-data (`file` + optional `forceOverrideDatasources`)
// and raw binary ZIP body (`?forceOverrideDatasources=true`).
func (h *Handler) ImportBundleHandler(c *gin.Context) {
	force := parseTruthyBool(c.Query("forceOverrideDatasources"))
	forceDatasetsRaw := strings.TrimSpace(c.Query("forceOverrideDatasets"))
	forceDatasets := parseTruthyBool(forceDatasetsRaw)
	forceDatasetsSet := forceDatasetsRaw != ""
	contentType := strings.ToLower(c.GetHeader("Content-Type"))

	var (
		readerAt io.ReaderAt
		size     int64
	)

	if strings.HasPrefix(contentType, "multipart/form-data") {
		if formForce := c.PostForm("forceOverrideDatasources"); formForce != "" {
			force = parseTruthyBool(formForce)
		}
		if formForceDatasets := c.PostForm("forceOverrideDatasets"); formForceDatasets != "" {
			forceDatasets = parseTruthyBool(formForceDatasets)
			forceDatasetsSet = true
		}
		fh, err := c.FormFile("file")
		if err != nil {
			response.WriteError(c, response.ErrBadRequest("请上传 .twinpkg 离线运行包文件（字段名 file）"))
			return
		}
		f, err := fh.Open()
		if err != nil {
			response.WriteError(c, response.ErrBadRequest("读取上传文件失败"))
			return
		}
		defer func() { _ = f.Close() }()
		if fh.Size > 0 {
			readerAt = f
			size = fh.Size
		} else {
			raw, readErr := io.ReadAll(io.LimitReader(f, h.deps.MaxBodyBytes+1))
			if readErr != nil {
				response.WriteError(c, response.ErrBadRequest("读取上传文件内容失败"))
				return
			}
			if int64(len(raw)) > h.deps.MaxBodyBytes {
				response.WriteError(c, response.ErrBadRequest("上传包体积超出最大限制"))
				return
			}
			readerAt = bytes.NewReader(raw)
			size = int64(len(raw))
		}
	} else {
		raw, err := io.ReadAll(io.LimitReader(c.Request.Body, h.deps.MaxBodyBytes+1))
		if err != nil {
			response.WriteError(c, response.ErrBadRequest("读取运行包请求体失败"))
			return
		}
		if len(raw) == 0 {
			response.WriteError(c, response.ErrBadRequest("请上传非空的 .twinpkg 运行包"))
			return
		}
		if int64(len(raw)) > h.deps.MaxBodyBytes {
			response.WriteError(c, response.ErrBadRequest("上传包体积超出最大限制"))
			return
		}
		readerAt = bytes.NewReader(raw)
		size = int64(len(raw))
	}

	res, err := h.deps.Importer.ImportZip(c.Request.Context(), readerAt, size, importer.ImportOptions{
		ForceOverrideDatasources: force,
		ForceOverrideDatasets:    forceDatasets,
		ForceOverrideDatasetsSet: forceDatasetsSet,
		Operator:                 operatorFromContext(c),
	})
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, res)
}

func parseTruthyBool(v string) bool {
	switch strings.ToLower(strings.TrimSpace(v)) {
	case "1", "true", "yes", "on":
		return true
	default:
		return false
	}
}
