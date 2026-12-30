package publishnode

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

func InstallHandler(group *gin.RouterGroup, svc *Service) {
	group.GET("", svc.ListHandler)
	group.GET("/:id", svc.GetHandler)
	group.POST("", svc.CreateHandler)
	group.PUT("/:id", svc.UpdateHandler)
	group.PATCH("/:id/status", svc.UpdateStatusHandler)
	group.DELETE("/:id", svc.DeleteHandler)
}

func (s *Service) ListHandler(c *gin.Context) {
	var q ListQuery
	if err := c.ShouldBindQuery(&q); err != nil {
		response.WriteError(c, response.ErrBadRequestI18n("common.invalid_query"))
		return
	}
	res, err := s.List(c.Request.Context(), q)
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, res)
}

func (s *Service) GetHandler(c *gin.Context) {
	item, err := s.GetByID(c.Request.Context(), c.Param("id"))
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, item)
}

func (s *Service) CreateHandler(c *gin.Context) {
	var req CreateRequest
	if !httpx.BindJSON(c, &req) {
		return
	}
	item, err := s.Create(c.Request.Context(), req, operatorFromContext(c))
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, item)
}

func (s *Service) UpdateHandler(c *gin.Context) {
	var req UpdateRequest
	if !httpx.BindJSON(c, &req) {
		return
	}
	item, err := s.Update(c.Request.Context(), c.Param("id"), req, operatorFromContext(c))
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, item)
}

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

func (s *Service) DeleteHandler(c *gin.Context) {
	if err := s.Delete(c.Request.Context(), c.Param("id")); err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, nil)
}
