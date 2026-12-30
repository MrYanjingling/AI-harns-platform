package scene

import (
	"encoding/json"
	"io"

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

func readSceneBody(c *gin.Context) ([]byte, error) {
	data, err := io.ReadAll(c.Request.Body)
	if err != nil {
		return nil, response.ErrBadRequest("读取场景内容失败")
	}
	if len(data) == 0 || !json.Valid(data) {
		return nil, response.ErrBadRequest("请求体不是合法的 JSON")
	}
	return data, nil
}

// ListHandler handles GET /api/v1/scenes.
func (s *Service) ListHandler(c *gin.Context) {
	var q SceneListQuery
	if err := c.ShouldBindQuery(&q); err != nil {
		response.WriteError(c, response.ErrBadRequest("查询参数无效"))
		return
	}
	res, err := s.List(c.Request.Context(), q)
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, res)
}

// GetHandler handles GET /api/v1/scenes/:id.
func (s *Service) GetHandler(c *gin.Context) {
	res, err := s.Get(c.Request.Context(), c.Param("id"))
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, res)
}

// CreateHandler handles POST /api/v1/scenes.
func (s *Service) CreateHandler(c *gin.Context) {
	raw, err := readSceneBody(c)
	if err != nil {
		response.WriteError(c, err)
		return
	}
	res, err := s.Create(c.Request.Context(), raw, operatorFromContext(c))
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, res)
}

// UpdateHandler handles PUT /api/v1/scenes/:id.
func (s *Service) UpdateHandler(c *gin.Context) {
	raw, err := readSceneBody(c)
	if err != nil {
		response.WriteError(c, err)
		return
	}
	res, err := s.Update(c.Request.Context(), c.Param("id"), raw, operatorFromContext(c))
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, res)
}

// DeleteHandler handles DELETE /api/v1/scenes/:id.
func (s *Service) DeleteHandler(c *gin.Context) {
	if err := s.Delete(c.Request.Context(), c.Param("id")); err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, nil)
}

// BatchDeleteHandler handles POST /api/v1/scenes/batch-delete.
func (s *Service) BatchDeleteHandler(c *gin.Context) {
	var req BatchDeleteScenesRequest
	if !httpx.BindJSON(c, &req) {
		return
	}
	res, err := s.BatchDelete(c.Request.Context(), req.SceneIDs)
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, res)
}

// DuplicateHandler handles POST /api/v1/scenes/:id/duplicate.
func (s *Service) DuplicateHandler(c *gin.Context) {
	var req DuplicateSceneRequest
	if c.Request.ContentLength > 0 {
		if err := c.ShouldBindJSON(&req); err != nil {
			response.WriteError(c, response.ErrBadRequest("请求参数无效"))
			return
		}
	}
	res, err := s.Duplicate(c.Request.Context(), c.Param("id"), req.Name, operatorFromContext(c))
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, res)
}
