package datasource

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

// InstallHandler registers all datasource routes on group, following the
// AI-harns-platform gateway InstallHandler convention.
func InstallHandler(group *gin.RouterGroup, svc *Service) {
	group.GET("", svc.ListHandler)
	group.POST("/test", svc.TestConfigHandler)
	group.GET("/:id", svc.GetHandler)
	group.POST("", svc.CreateHandler)
	group.PUT("/:id", svc.UpdateHandler)
	group.PATCH("/:id/status", svc.UpdateStatusHandler)
	group.POST("/:id/test", svc.TestByIDHandler)
	group.POST("/:id/sync-datasets", svc.SyncDatasetsHandler)
	group.DELETE("/:id", svc.DeleteHandler)
}

// ListHandler handles GET /api/v1/datasources.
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

// GetHandler handles GET /api/v1/datasources/:id.
func (s *Service) GetHandler(c *gin.Context) {
	ds, err := s.GetByID(c.Request.Context(), c.Param("id"))
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, ds)
}

// CreateHandler handles POST /api/v1/datasources.
func (s *Service) CreateHandler(c *gin.Context) {
	var req CreateRequest
	if !httpx.BindJSON(c, &req) {
		return
	}
	ds, err := s.Create(c.Request.Context(), req, operatorFromContext(c))
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, ds)
}

// UpdateHandler handles PUT /api/v1/datasources/:id.
func (s *Service) UpdateHandler(c *gin.Context) {
	var req UpdateRequest
	if !httpx.BindJSON(c, &req) {
		return
	}
	ds, err := s.Update(c.Request.Context(), c.Param("id"), req, operatorFromContext(c))
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, ds)
}

// UpdateStatusHandler handles PATCH /api/v1/datasources/:id/status.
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

// DeleteHandler handles DELETE /api/v1/datasources/:id.
func (s *Service) DeleteHandler(c *gin.Context) {
	if err := s.Delete(c.Request.Context(), c.Param("id")); err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, nil)
}

// TestConfigHandler handles POST /api/v1/datasources/test.
func (s *Service) TestConfigHandler(c *gin.Context) {
	var req TestRequest
	if !httpx.BindJSON(c, &req) {
		return
	}
	res, err := s.TestByConfig(c.Request.Context(), req)
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, res)
}

// TestByIDHandler handles POST /api/v1/datasources/:id/test.
func (s *Service) TestByIDHandler(c *gin.Context) {
	res, err := s.TestByID(c.Request.Context(), c.Param("id"))
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, res)
}

// SyncDatasetsHandler handles POST /api/v1/datasources/:id/sync-datasets.
func (s *Service) SyncDatasetsHandler(c *gin.Context) {
	res, err := s.SyncDatasets(c.Request.Context(), c.Param("id"), operatorFromContext(c))
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, res)
}
