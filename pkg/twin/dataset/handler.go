package dataset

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

// InstallHandler registers all dataset routes on group, following the
// AI-harns-platform gateway InstallHandler convention.
func InstallHandler(group *gin.RouterGroup, svc *Service) {
	group.GET("", svc.ListHandler)
	group.POST("/test", svc.TestConfigHandler)
	group.POST("/sync-mqtt-schema", svc.SyncMQTTSchemaHandler)
	group.POST("/sync-websocket-schema", svc.SyncWebSocketSchemaHandler)
	group.POST("/test-control", svc.TestControlByConfigHandler)
	group.GET("/:id", svc.GetHandler)
	group.GET("/:id/devices", svc.ListDevicesHandler)
	group.POST("", svc.CreateHandler)
	group.PUT("/:id", svc.UpdateHandler)
	group.PATCH("/:id/status", svc.UpdateStatusHandler)
	group.POST("/:id/test", svc.TestByIDHandler)
	group.POST("/:id/control", svc.ControlByIDHandler)
	group.DELETE("/:id", svc.DeleteHandler)
	group.POST("/batch-delete", svc.BatchDeleteHandler)
}

// ListHandler handles GET /api/v1/datasets.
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

// GetHandler handles GET /api/v1/datasets/:id.
func (s *Service) GetHandler(c *gin.Context) {
	d, err := s.GetByID(c.Request.Context(), c.Param("id"))
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, d)
}

// CreateHandler handles POST /api/v1/datasets.
func (s *Service) CreateHandler(c *gin.Context) {
	var req CreateRequest
	if !httpx.BindJSON(c, &req) {
		return
	}
	d, err := s.Create(c.Request.Context(), req, operatorFromContext(c))
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, d)
}

// UpdateHandler handles PUT /api/v1/datasets/:id.
func (s *Service) UpdateHandler(c *gin.Context) {
	body, err := io.ReadAll(c.Request.Body)
	if err != nil {
		response.WriteError(c, response.ErrBadRequestI18n("common.read_body_failed"))
		return
	}
	var req UpdateRequest
	if err := json.Unmarshal(body, &req); err != nil {
		response.WriteError(c, response.ErrBadRequestI18n("common.invalid_json"))
		return
	}
	var rawMap map[string]json.RawMessage
	if json.Unmarshal(body, &rawMap) == nil {
		if _, ok := rawMap["fieldsSchema"]; ok {
			req.HasFieldsSchema = true
		}
	}
	d, err := s.Update(c.Request.Context(), c.Param("id"), req, operatorFromContext(c))
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, d)
}

// UpdateStatusHandler handles PATCH /api/v1/datasets/:id/status.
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

// DeleteHandler handles DELETE /api/v1/datasets/:id.
func (s *Service) DeleteHandler(c *gin.Context) {
	if err := s.Delete(c.Request.Context(), c.Param("id")); err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, nil)
}

// BatchDeleteHandler handles POST /api/v1/datasets/batch-delete.
func (s *Service) BatchDeleteHandler(c *gin.Context) {
	var req BatchDeleteRequest
	if !httpx.BindJSON(c, &req) {
		return
	}
	deleted, err := s.BatchDelete(c.Request.Context(), req.IDs, operatorFromContext(c))
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, gin.H{"deleted": deleted})
}

// TestConfigHandler handles POST /api/v1/datasets/test.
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

// TestByIDHandler handles POST /api/v1/datasets/:id/test.
func (s *Service) TestByIDHandler(c *gin.Context) {
	var req TestByIDRequest
	if c.Request.ContentLength > 0 {
		if !httpx.BindJSON(c, &req) {
			return
		}
	}
	res, err := s.TestByID(c.Request.Context(), c.Param("id"), req, operatorFromContext(c))
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, res)
}

// TestControlByConfigHandler handles POST /api/v1/datasets/test-control.
func (s *Service) TestControlByConfigHandler(c *gin.Context) {
	var req ControlTestRequest
	if !httpx.BindJSON(c, &req) {
		return
	}
	res, err := s.TestControlByConfig(c.Request.Context(), req)
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, res)
}

// SyncWebSocketSchemaHandler handles POST /api/v1/datasets/sync-websocket-schema.
func (s *Service) SyncWebSocketSchemaHandler(c *gin.Context) {
	var req WebSocketSchemaSyncRequest
	if !httpx.BindJSON(c, &req) {
		return
	}
	res, err := s.SyncWebSocketSchema(c.Request.Context(), req)
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, res)
}

// SyncMQTTSchemaHandler handles POST /api/v1/datasets/sync-mqtt-schema.
func (s *Service) SyncMQTTSchemaHandler(c *gin.Context) {
	var req MQTTSchemaSyncRequest
	if !httpx.BindJSON(c, &req) {
		return
	}
	res, err := s.SyncMQTTSchema(c.Request.Context(), req)
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, res)
}

// ControlByIDHandler handles POST /api/v1/datasets/:id/control.
func (s *Service) ControlByIDHandler(c *gin.Context) {
	var req ControlRequest
	if !httpx.BindJSON(c, &req) {
		return
	}
	res, err := s.ControlByID(c.Request.Context(), c.Param("id"), req, operatorFromContext(c))
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, res)
}

// ListDevicesHandler handles GET /api/v1/datasets/:id/devices?keyword=...
// and queries live IoT devices belonging to a harnsIot dataset's ThingModel.
func (s *Service) ListDevicesHandler(c *gin.Context) {
	items, err := s.ListDatasetDevices(c.Request.Context(), c.Param("id"), c.Query("keyword"))
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, gin.H{
		"total": len(items),
		"list":  items,
	})
}
