package publish

import (
	"archive/zip"
	"bytes"
	"fmt"
	"net/http"
	"strings"
	"time"

	"github.com/gin-gonic/gin"

	"harns-platform/pkg/twin/apis/response"
	"harns-platform/pkg/twin/httpx"
	"harns-platform/pkg/twin/user"
)

// InstallHandler mounts scene publish/export endpoints onto `/api/v1/scenes`.
func InstallHandler(sceneGroup *gin.RouterGroup, svc *Service) {
	sceneGroup.GET("/:id/publish-preview", svc.PreviewHandler)
	sceneGroup.POST("/batch-export-bundle", svc.BatchExportBundleHandler)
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
	sceneID := c.Param("id")
	zipBytes, fileName, err := s.BuildArchive(c.Request.Context(), sceneID, s.resolveArchiveVersion(c.Request.Context(), sceneID), req.Options, operatorFromContext(c))
	if err != nil {
		response.WriteError(c, err)
		return
	}
	c.Header("Content-Type", "application/zip")
	c.Header("Content-Disposition", contentDispositionAttachment(fileName))
	c.Data(http.StatusOK, "application/zip", zipBytes)
}

func (s *Service) BatchExportBundleHandler(c *gin.Context) {
	var req BatchExportRequest
	if !httpx.BindJSON(c, &req) {
		return
	}
	seen := make(map[string]struct{}, len(req.SceneIDs))
	sceneIDs := make([]string, 0, len(req.SceneIDs))
	for _, rawID := range req.SceneIDs {
		id := strings.TrimSpace(rawID)
		if id == "" {
			continue
		}
		if _, ok := seen[id]; ok {
			continue
		}
		seen[id] = struct{}{}
		sceneIDs = append(sceneIDs, id)
	}
	if len(sceneIDs) == 0 {
		response.WriteError(c, response.ErrBadRequest("请选择要导出的场景"))
		return
	}
	type archiveItem struct {
		name string
		data []byte
	}
	items := make([]archiveItem, 0, len(sceneIDs))
	usedNames := make(map[string]int)
	operator := operatorFromContext(c)
	for _, sceneID := range sceneIDs {
		version := s.resolveArchiveVersion(c.Request.Context(), sceneID)
		zipBytes, fileName, err := s.BuildArchive(c.Request.Context(), sceneID, version, req.Options, operator)
		if err != nil {
			response.WriteError(c, err)
			return
		}
		usedNames[fileName]++
		if usedNames[fileName] > 1 {
			fileName = strings.TrimSuffix(fileName, ".twinpkg") + fmt.Sprintf("-%d.twinpkg", usedNames[fileName])
		}
		items = append(items, archiveItem{name: fileName, data: zipBytes})
	}
	var buf bytes.Buffer
	zw := zip.NewWriter(&buf)
	for _, item := range items {
		w, err := zw.Create(item.name)
		if err != nil {
			response.WriteError(c, response.ErrInternal("生成导出压缩包失败"))
			return
		}
		if _, err := w.Write(item.data); err != nil {
			response.WriteError(c, response.ErrInternal("生成导出压缩包失败"))
			return
		}
	}
	if err := zw.Close(); err != nil {
		response.WriteError(c, response.ErrInternal("生成导出压缩包失败"))
		return
	}
	outName := "scenes-export-" + time.Now().Format("20060102-150405") + ".zip"
	c.Header("Content-Type", "application/zip")
	c.Header("Content-Disposition", contentDispositionAttachment(outName))
	c.Data(http.StatusOK, "application/zip", buf.Bytes())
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
