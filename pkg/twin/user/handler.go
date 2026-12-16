package user

import (
	"github.com/gin-gonic/gin"

	"harns-platform/pkg/twin/apis/response"
	"harns-platform/pkg/twin/httpx"
)

// OperatorKey is the Gin context key set by auth middleware for the current username.
const OperatorKey = "auth.userName"

func operatorFromContext(c *gin.Context) string {
	if v, ok := c.Get(OperatorKey); ok {
		if name, ok := v.(string); ok && name != "" {
			return name
		}
	}
	return "system"
}

// List handles GET /api/v1/users.
func (s *Service) ListHandler(c *gin.Context) {
	var q ListQuery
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

// GetHandler handles GET /api/v1/users/:id.
func (s *Service) GetHandler(c *gin.Context) {
	u, err := s.GetByID(c.Request.Context(), c.Param("id"))
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, u)
}

// CreateHandler handles POST /api/v1/users.
func (s *Service) CreateHandler(c *gin.Context) {
	var req CreateUserRequest
	if !httpx.BindJSON(c, &req) {
		return
	}
	u, err := s.Create(c.Request.Context(), req, operatorFromContext(c))
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, u)
}

// UpdateHandler handles PUT /api/v1/users/:id.
func (s *Service) UpdateHandler(c *gin.Context) {
	var req UpdateUserRequest
	if !httpx.BindJSON(c, &req) {
		return
	}
	u, err := s.Update(c.Request.Context(), c.Param("id"), req, operatorFromContext(c))
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, u)
}

// UpdateStatusHandler handles PATCH /api/v1/users/:id/status.
func (s *Service) UpdateStatusHandler(c *gin.Context) {
	var req UpdateStatusRequest
	if !httpx.BindJSON(c, &req) {
		return
	}
	if err := s.UpdateStatus(c.Request.Context(), c.Param("id"), req.Status, operatorFromContext(c)); err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, nil)
}

// ResetPasswordHandler handles PUT /api/v1/users/:id/password.
func (s *Service) ResetPasswordHandler(c *gin.Context) {
	var req ResetPasswordRequest
	if !httpx.BindJSON(c, &req) {
		return
	}
	if err := s.ResetPassword(c.Request.Context(), c.Param("id"), req.NewPassword, operatorFromContext(c)); err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, nil)
}

// DeleteHandler handles DELETE /api/v1/users/:id.
func (s *Service) DeleteHandler(c *gin.Context) {
	if err := s.Delete(c.Request.Context(), c.Param("id")); err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, nil)
}
