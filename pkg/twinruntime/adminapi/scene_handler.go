package adminapi

import (
	"strings"

	"github.com/gin-gonic/gin"

	"harns-platform/pkg/twin/apis"
	"harns-platform/pkg/twin/apis/response"
	"harns-platform/pkg/twin/httpx"
	"harns-platform/pkg/twinruntime/cache"
	"harns-platform/pkg/twinruntime/store"
)

type updateSceneStatusRequest struct {
	Status int `json:"status"`
}

// ListScenesHandler handles GET /api/v1/scenes.
func (h *Handler) ListScenesHandler(c *gin.Context) {
	var q store.SceneListQuery
	if err := c.ShouldBindQuery(&q); err != nil {
		response.WriteError(c, response.ErrBadRequest("查询参数格式错误"))
		return
	}
	items, total, err := h.deps.Store.ListScenes(c.Request.Context(), q)
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, apis.NewPageResult(items, total, q.PageQuery))
}

// GetSceneHandler handles GET /api/v1/scenes/:id.
func (h *Handler) GetSceneHandler(c *gin.Context) {
	id := strings.TrimSpace(c.Param("id"))
	sc, err := h.deps.Store.GetScene(c.Request.Context(), id)
	if err != nil {
		response.WriteError(c, err)
		return
	}
	refBy, _ := h.deps.Store.ListReferencingScenesQ(c.Request.Context(), h.deps.Store.DB(), id)
	var reachable []cache.ReachableSceneMeta
	if closure := h.deps.Cache.GetClosure(id); closure != nil {
		reachable = closure.ReachableMetas
	} else {
		reachable = []cache.ReachableSceneMeta{}
	}
	response.WriteOK(c, gin.H{
		"id":                 sc.ID,
		"category":           sc.Category,
		"name":               sc.Name,
		"description":        sc.Description,
		"mode":               sc.Mode,
		"nodeCount":          sc.NodeCount,
		"releaseVersion":     sc.ReleaseVersion,
		"releaseNote":        sc.ReleaseNote,
		"packageId":          sc.PackageID,
		"thumbnailUrl":       sc.ThumbnailURL,
		"referencedSceneIds": sc.ReferencedSceneIDs,
		"referencedBy":       refBy,
		"reachableScenes":    reachable,
		"allowedDatasetIds":  sc.AllowedDatasetIDs,
		"status":             sc.Status,
		"sourceUpdatedAt":    sc.SourceUpdatedAt,
		"importedBy":         sc.ImportedBy,
		"importedAt":         sc.ImportedAt,
	})
}

// UpdateSceneStatusHandler handles PATCH /api/v1/scenes/:id/status.
func (h *Handler) UpdateSceneStatusHandler(c *gin.Context) {
	id := strings.TrimSpace(c.Param("id"))
	var req updateSceneStatusRequest
	if !httpx.BindJSON(c, &req) {
		return
	}
	if req.Status != store.SceneStatusDisabled && req.Status != store.SceneStatusEnabled {
		response.WriteError(c, response.ErrBadRequest("status 仅支持 0（下线）或 1（上线）"))
		return
	}
	if req.Status == store.SceneStatusEnabled {
		if _, err := h.deps.Store.GetScene(c.Request.Context(), id); err != nil {
			response.WriteError(c, err)
			return
		}
		links, err := h.deps.Store.ListLinksByScene(c.Request.Context(), id)
		if err != nil {
			response.WriteError(c, err)
			return
		}
		if len(links) == 0 {
			response.WriteError(c, response.ErrBadRequest("请先生成访问链接后再上线场景"))
			return
		}
	}
	if err := h.deps.Store.UpdateSceneStatus(c.Request.Context(), id, req.Status); err != nil {
		response.WriteError(c, err)
		return
	}
	if err := h.deps.Cache.Reload(c.Request.Context()); err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, gin.H{"id": id, "status": req.Status})
}

// DeleteSceneHandler handles DELETE /api/v1/scenes/:id?force=true.
func (h *Handler) DeleteSceneHandler(c *gin.Context) {
	id := strings.TrimSpace(c.Param("id"))
	force := parseTruthyBool(c.Query("force"))
	res, err := h.deps.Importer.DeleteScene(c.Request.Context(), id, force)
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, res)
}
