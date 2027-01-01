package resourcefile

import (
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

// ListHandler handles GET /api/v1/file-library.
func (s *Service) ListHandler(c *gin.Context) {
	var q FileListQuery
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

// GetHandler handles GET /api/v1/file-library/:id.
func (s *Service) GetHandler(c *gin.Context) {
	res, err := s.Get(c.Request.Context(), c.Param("id"))
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, res)
}

// CreateHandler handles POST /api/v1/file-library.
func (s *Service) CreateHandler(c *gin.Context) {
	var req CreateFileRequest
	if !httpx.BindJSON(c, &req) {
		return
	}
	res, err := s.Create(c.Request.Context(), req, operatorFromContext(c))
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, res)
}

// UpdateHandler handles PUT /api/v1/file-library/:id.
func (s *Service) UpdateHandler(c *gin.Context) {
	var req UpdateFileRequest
	if !httpx.BindJSON(c, &req) {
		return
	}
	res, err := s.Update(c.Request.Context(), c.Param("id"), req, operatorFromContext(c))
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, res)
}

// DeleteHandler handles DELETE /api/v1/file-library/:id.
func (s *Service) DeleteHandler(c *gin.Context) {
	if err := s.Delete(c.Request.Context(), c.Param("id")); err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, nil)
}

// BatchDeleteHandler handles POST /api/v1/file-library/batch-delete.
func (s *Service) BatchDeleteHandler(c *gin.Context) {
	var req BatchDeleteFilesRequest
	if !httpx.BindJSON(c, &req) {
		return
	}
	res, err := s.BatchDelete(c.Request.Context(), req.FileIDs)
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, res)
}
