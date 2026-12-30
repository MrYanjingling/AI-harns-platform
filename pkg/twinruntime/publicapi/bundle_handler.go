package publicapi

import (
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"net/http"
	"strings"
	"time"

	"github.com/gin-gonic/gin"

	"harns-platform/pkg/twin/apis/response"
	"harns-platform/pkg/twinruntime/cache"
	"harns-platform/pkg/twinruntime/guard"
	"harns-platform/pkg/twinruntime/store"
)

// GetEntryBundleHandler handles GET /api/runtime/v1/bundle and returns the entry scene snapshot,
// inlined custom resource assets, and reachable scene directory for cross-scene navigation.
func (h *Handler) GetEntryBundleHandler(c *gin.Context) {
	claims := guard.ClaimsFromContext(c)
	if claims == nil {
		response.WriteError(c, response.ErrForbidden("访问被拒绝：会话无效"))
		return
	}
	sc := h.deps.Cache.GetScene(claims.EntrySceneID)
	if sc == nil || sc.Status != store.SceneStatusEnabled {
		response.WriteError(c, response.ErrForbidden("访问被拒绝：该场景已下线"))
		return
	}

	etag := computeSceneETag(sc, claims.AllowControl)
	c.Header("ETag", etag)
	c.Header("Cache-Control", "private, no-cache")
	if match := strings.TrimSpace(c.GetHeader("If-None-Match")); match != "" && match == etag {
		c.Status(http.StatusNotModified)
		return
	}

	var reachable []cache.ReachableSceneMeta
	if closure := h.deps.Cache.GetClosure(sc.ID); closure != nil {
		reachable = closure.ReachableMetas
	} else {
		reachable = []cache.ReachableSceneMeta{}
	}

	resources := sc.ResourcesJSON
	if resources == nil {
		resources = []json.RawMessage{}
	}
	refs := sc.ReferencedSceneIDs
	if refs == nil {
		refs = []string{}
	}

	response.WriteOK(c, gin.H{
		"id":                 sc.ID,
		"name":               sc.Name,
		"category":           sc.Category,
		"mode":               sc.Mode,
		"releaseVersion":     sc.ReleaseVersion,
		"allowControl":       claims.AllowControl,
		"scene":              sc.SceneJSON,
		"resources":          resources,
		"referencedSceneIds": refs,
		"reachableScenes":    reachable,
	})
}

func computeSceneETag(sc *store.RuntimeScene, allowControl bool) string {
	ctrlFlag := "0"
	if allowControl {
		ctrlFlag = "1"
	}
	raw := sc.ID + "|" + sc.PackageID + "|" + sc.SourceUpdatedAt.UTC().Format(time.RFC3339Nano) + "|" + ctrlFlag
	sum := sha256.Sum256([]byte(raw))
	return `"` + hex.EncodeToString(sum[:12]) + `"`
}
