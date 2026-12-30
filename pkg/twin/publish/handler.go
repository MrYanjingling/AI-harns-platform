package publish

import (
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"

	"harns-platform/pkg/twin/apis/response"
	"harns-platform/pkg/twin/httpx"
	"harns-platform/pkg/twin/user"
)

// InstallHandler mounts scene publish/export endpoints onto `/api/v1/scenes`.
func InstallHandler(sceneGroup *gin.RouterGroup, svc *Service) {
	sceneGroup.GET("/:id/publish-preview", svc.PreviewHandler)
	sceneGroup.POST("/:id/export-bundle", svc.ExportBundleHandler)
	sceneGroup.POST("/:id/publish", svc.PushHandler)
	sceneGroup.POST("/:id/tasks", svc.CreateTaskHandler)
}

// InstallTaskHandler mounts async publish task query/cancel endpoints on /api/v1/tasks.
func InstallTaskHandler(taskGroup *gin.RouterGroup, svc *Service) {
	taskGroup.GET("", svc.ListTasksHandler)
	taskGroup.GET("/:id", svc.GetTaskHandler)
	taskGroup.POST("/batch", svc.CreateBatchTasksHandler)
	taskGroup.POST("/:id/cancel", svc.CancelTaskHandler)
}

func (s *Service) PreviewHandler(c *gin.Context) {
	res, err := s.Preview(c.Request.Context(), c.Param("id"))
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, res)
}

func (s *Service) ExportBundleHandler(c *gin.Context) {
	var req ExportRequest
	if c.Request.ContentLength > 0 {
		if !httpx.BindJSON(c, &req) {
			return
		}
	}
	zipBytes, fileName, err := s.BuildArchive(c.Request.Context(), c.Param("id"), req, operatorFromContext(c))
	if err != nil {
		response.WriteError(c, err)
		return
	}
	c.Header("Content-Type", "application/zip")
	c.Header("Content-Disposition", contentDispositionAttachment(fileName))
	c.Data(http.StatusOK, "application/zip", zipBytes)
}

func (s *Service) PushHandler(c *gin.Context) {
	var req PushRequest
	if c.Request.ContentLength > 0 {
		if !httpx.BindJSON(c, &req) {
			return
		}
	}
	res, err := s.PushToRuntime(c.Request.Context(), c.Param("id"), req, operatorFromContext(c))
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, res)
}

func (s *Service) CreateTaskHandler(c *gin.Context) {
	var req PushRequest
	if c.Request.ContentLength > 0 {
		if !httpx.BindJSON(c, &req) {
			return
		}
	}
	tasks, err := s.EnqueueTasksForScene(c.Request.Context(), c.Param("id"), req, operatorFromContext(c))
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, gin.H{"tasks": tasks})
}

func (s *Service) CreateBatchTasksHandler(c *gin.Context) {
	var req BatchPublishTaskRequest
	if !httpx.BindJSON(c, &req) {
		return
	}
	tasks, err := s.EnqueueBatchTasks(c.Request.Context(), req.SceneIDs, req.PushRequest, operatorFromContext(c))
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, gin.H{"tasks": tasks})
}

func (s *Service) ListTasksHandler(c *gin.Context) {
	var q PublishTaskListQuery
	if err := c.ShouldBindQuery(&q); err != nil {
		response.WriteError(c, response.ErrBadRequest("查询参数无效"))
		return
	}
	res, err := s.ListTasks(c.Request.Context(), q)
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, res)
}

func (s *Service) GetTaskHandler(c *gin.Context) {
	task, err := s.GetTask(c.Request.Context(), c.Param("id"))
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, task)
}

func (s *Service) CancelTaskHandler(c *gin.Context) {
	task, err := s.CancelTask(c.Request.Context(), c.Param("id"))
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, task)
}

func operatorFromContext(c *gin.Context) string {
	if v, ok := c.Get(user.OperatorKey); ok {
		if str, ok := v.(string); ok && strings.TrimSpace(str) != "" {
			return strings.TrimSpace(str)
		}
	}
	return "admin"
}
