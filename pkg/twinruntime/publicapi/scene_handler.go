package publicapi

import (
	"encoding/json"
	"strings"

	"github.com/gin-gonic/gin"

	"harns-platform/pkg/twin/apis/response"
	"harns-platform/pkg/twinruntime/guard"
	"harns-platform/pkg/twinruntime/store"
)

// GetReachableSceneHandler handles GET /api/runtime/v1/scenes/:targetSceneId.
// Only scenes belonging to the BFS reachable closure `Reachable(claims.EntrySceneID)` may be loaded;
// arbitrary scene enumeration outside the entry scene's closure is rejected with HTTP 403.
func (h *Handler) GetReachableSceneHandler(c *gin.Context) {
	claims := guard.ClaimsFromContext(c)
	if claims == nil {
		response.WriteError(c, response.ErrForbidden("访问被拒绝：会话无效"))
		return
	}
	targetKey := strings.TrimSpace(c.Param("targetSceneId"))
	if targetKey == "" {
		response.WriteError(c, response.ErrBadRequest("目标场景 ID 不能为空"))
		return
	}

	target, ok := h.deps.Cache.ResolveSceneByIDOrName(claims.EntrySceneID, targetKey)
	if !ok || target == nil {
		response.WriteError(c, response.ErrForbidden("目标场景未导入或不在当前发布链接的可达授权范围内"))
		return
	}
	if target.Status != store.SceneStatusEnabled {
		response.WriteError(c, response.ErrForbidden("目标场景已下线"))
		return
	}

	resources := target.ResourcesJSON
	if resources == nil {
		resources = []json.RawMessage{}
	}
	refs := target.ReferencedSceneIDs
	if refs == nil {
		refs = []string{}
	}

	response.WriteOK(c, gin.H{
		"id":                 target.ID,
		"name":               target.Name,
		"category":           target.Category,
		"mode":               target.Mode,
		"releaseVersion":     target.ReleaseVersion,
		"scene":              target.SceneJSON,
		"resources":          resources,
		"referencedSceneIds": refs,
	})
}
