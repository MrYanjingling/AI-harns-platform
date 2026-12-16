package resource

import (
	"encoding/json"
	"io"
	"mime/multipart"
	"strconv"
	"strings"

	"github.com/gin-gonic/gin"

	"harns-platform/pkg/twin/apis/response"
	"harns-platform/pkg/twin/httpx"
	"harns-platform/pkg/twin/user"
)

func operatorFromContext(c *gin.Context) string {
	if v, ok := c.Get(user.OperatorKey); ok {
		if name, ok := v.(string); ok && name != "" {
			return name
		}
	}
	return "system"
}

// ── Category HTTP Handlers ──

// ListCategoriesHandler handles GET /api/v1/categories.
func (s *Service) ListCategoriesHandler(c *gin.Context) {
	var q CategoryListQuery
	if err := c.ShouldBindQuery(&q); err != nil {
		response.WriteError(c, response.ErrBadRequest("查询参数无效"))
		return
	}
	res, err := s.ListCategories(c.Request.Context(), q)
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, res)
}

// GetCategoryHandler handles GET /api/v1/categories/:id.
func (s *Service) GetCategoryHandler(c *gin.Context) {
	cat, err := s.GetCategory(c.Request.Context(), c.Param("id"))
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, cat)
}

// CreateCategoryHandler handles POST /api/v1/categories.
func (s *Service) CreateCategoryHandler(c *gin.Context) {
	var req CreateCategoryRequest
	if !httpx.BindJSON(c, &req) {
		return
	}
	cat, err := s.CreateCategory(c.Request.Context(), req)
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, cat)
}

// UpdateCategoryHandler handles PUT /api/v1/categories/:id.
func (s *Service) UpdateCategoryHandler(c *gin.Context) {
	var req UpdateCategoryRequest
	if !httpx.BindJSON(c, &req) {
		return
	}
	cat, err := s.UpdateCategory(c.Request.Context(), c.Param("id"), req)
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, cat)
}

// DeleteCategoryHandler handles DELETE /api/v1/categories/:id.
func (s *Service) DeleteCategoryHandler(c *gin.Context) {
	if err := s.DeleteCategory(c.Request.Context(), c.Param("id")); err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, nil)
}

// ── Resource Asset HTTP Handlers ──

// ListAssetsHandler handles GET /api/v1/resources.
func (s *Service) ListAssetsHandler(c *gin.Context) {
	var q AssetListQuery
	if err := c.ShouldBindQuery(&q); err != nil {
		response.WriteError(c, response.ErrBadRequest("查询参数无效"))
		return
	}
	res, err := s.ListAssets(c.Request.Context(), q)
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, res)
}

// GetAssetHandler handles GET /api/v1/resources/:id.
func (s *Service) GetAssetHandler(c *gin.Context) {
	detail, err := s.GetAssetDetail(c.Request.Context(), c.Param("id"))
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, detail)
}

// CreateAssetHandler handles POST /api/v1/resources.
func (s *Service) CreateAssetHandler(c *gin.Context) {
	var req CreateAssetRequest
	if !httpx.BindJSON(c, &req) {
		return
	}
	asset, err := s.CreateAsset(c.Request.Context(), req, operatorFromContext(c))
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, asset)
}

// UpdateAssetHandler handles PUT /api/v1/resources/:id.
func (s *Service) UpdateAssetHandler(c *gin.Context) {
	var req UpdateAssetRequest
	if !httpx.BindJSON(c, &req) {
		return
	}
	asset, err := s.UpdateAsset(c.Request.Context(), c.Param("id"), req, operatorFromContext(c))
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, asset)
}

// SaveAssetHandler handles PUT /api/v1/resources/:id/save (multipart/form-data: file=.json, icon=.png).
func (s *Service) SaveAssetHandler(c *gin.Context) {
	fh, err := c.FormFile("file")
	if err != nil {
		response.WriteError(c, response.ErrBadRequest("请上传资产 JSON 文件（字段名 file）"))
		return
	}
	docData, err := readMultipartFile(fh)
	if err != nil {
		response.WriteError(c, response.ErrBadRequest("读取资产文件失败"))
		return
	}

	var iconData []byte
	if iconFH, iconErr := c.FormFile("icon"); iconErr == nil && iconFH != nil {
		iconData, err = readMultipartFile(iconFH)
		if err != nil {
			response.WriteError(c, response.ErrBadRequest("读取缩略图失败"))
			return
		}
	}

	input := SaveAssetInput{
		Name:     c.PostForm("name"),
		DocData:  docData,
		IconData: iconData,
	}
	if v, ok := c.GetPostForm("categoryId"); ok {
		input.CategoryID = &v
	}
	if v, ok := c.GetPostForm("description"); ok {
		input.Description = &v
	}
	if rawTags, ok := c.GetPostForm("tags"); ok {
		var tags []string
		if strings.TrimSpace(rawTags) != "" {
			if err := json.Unmarshal([]byte(rawTags), &tags); err != nil {
				response.WriteError(c, response.ErrBadRequest("tags 必须是合法的 JSON 字符串数组"))
				return
			}
		}
		input.Tags = tags
		input.HasTags = true
	}
	if rawFonts, ok := c.GetPostForm("fonts"); ok {
		var fonts []string
		if strings.TrimSpace(rawFonts) != "" {
			if err := json.Unmarshal([]byte(rawFonts), &fonts); err != nil {
				response.WriteError(c, response.ErrBadRequest("fonts 必须是合法的 JSON 字符串数组"))
				return
			}
		}
		input.Fonts = fonts
		input.HasFonts = true
	}
	if v, ok := parseOptionalInt(c, "stateCount"); ok {
		input.StateCount = &v
	}
	if v, ok := parseOptionalInt(c, "dataBindingCount"); ok {
		input.DataBindingCount = &v
	}
	if v, ok := parseOptionalInt(c, "animBindingCount"); ok {
		input.AnimBindingCount = &v
	}

	asset, err := s.SaveAssetDesign(c.Request.Context(), c.Param("id"), input, operatorFromContext(c))
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, asset)
}

// DuplicateAssetHandler handles POST /api/v1/resources/:id/duplicate.
func (s *Service) DuplicateAssetHandler(c *gin.Context) {
	var req DuplicateAssetRequest
	if c.Request.ContentLength > 0 {
		if !httpx.BindJSON(c, &req) {
			return
		}
	}
	asset, err := s.DuplicateAsset(c.Request.Context(), c.Param("id"), req, operatorFromContext(c))
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, asset)
}

// DeleteAssetHandler handles DELETE /api/v1/resources/:id.
func (s *Service) DeleteAssetHandler(c *gin.Context) {
	if err := s.DeleteAsset(c.Request.Context(), c.Param("id")); err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, nil)
}

func readMultipartFile(fh *multipart.FileHeader) ([]byte, error) {
	rc, err := fh.Open()
	if err != nil {
		return nil, err
	}
	defer func() { _ = rc.Close() }()
	return io.ReadAll(rc)
}

func parseOptionalInt(c *gin.Context, key string) (int, bool) {
	raw, ok := c.GetPostForm(key)
	if !ok || strings.TrimSpace(raw) == "" {
		return 0, false
	}
	v, err := strconv.Atoi(strings.TrimSpace(raw))
	if err != nil || v < 0 {
		return 0, false
	}
	return v, true
}
