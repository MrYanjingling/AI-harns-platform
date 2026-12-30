package publicapi

import (
	"crypto/subtle"
	"strings"
	"time"

	"github.com/gin-gonic/gin"

	"harns-platform/pkg/twin/apis/response"
	"harns-platform/pkg/twin/httpx"
	"harns-platform/pkg/twinruntime/guard"
	"harns-platform/pkg/twinruntime/store"
)

type bootstrapRequest struct {
	PublishCode string `json:"publishCode"`
	AccessToken string `json:"accessToken"`
}

// BootstrapHandler handles POST /api/runtime/v1/bootstrap.
// Any failure (missing/disabled link, expired, IP rejected, missing/invalid accessToken, offline scene)
// returns HTTP 403 Forbidden so the visitor SPA directly renders the Access Denied page.
func (h *Handler) BootstrapHandler(c *gin.Context) {
	var req bootstrapRequest
	if !httpx.BindJSON(c, &req) {
		return
	}
	code := strings.TrimSpace(req.PublishCode)
	if code == "" {
		response.WriteError(c, response.ErrForbidden("访问被拒绝：无效的发布链接"))
		return
	}

	link := h.deps.Cache.GetLinkByCode(code)
	if link == nil || !link.Enabled {
		response.WriteError(c, response.ErrForbidden("访问被拒绝：发布链接不存在或已停用"))
		return
	}
	if link.ExpiresAt != nil && time.Now().UTC().After(link.ExpiresAt.UTC()) {
		response.WriteError(c, response.ErrForbidden("访问被拒绝：发布链接已过期"))
		return
	}
	clientIP := c.ClientIP()
	if !guard.MatchIPWhitelist(clientIP, link.IPWhitelist) {
		response.WriteError(c, response.ErrForbidden("访问被拒绝：当前客户端 IP 未在白名单中"))
		return
	}

	sc := h.deps.Cache.GetScene(link.SceneID)
	if sc == nil || sc.Status != store.SceneStatusEnabled {
		response.WriteError(c, response.ErrForbidden("访问被拒绝：该场景已下线"))
		return
	}

	if link.AuthMode == store.AuthModeAccessToken {
		provided := strings.TrimSpace(req.AccessToken)
		if provided == "" {
			provided = strings.TrimSpace(c.GetHeader("X-Access-Token"))
		}
		expected := strings.TrimSpace(link.AccessToken)
		if expected == "" || len(provided) != len(expected) || subtle.ConstantTimeCompare([]byte(provided), []byte(expected)) != 1 {
			response.WriteError(c, response.ErrForbidden("访问被拒绝：缺少访问凭证或令牌无效"))
			return
		}
	}

	rtToken, exp, err := h.signer.IssueToken(link)
	if err != nil {
		response.WriteError(c, response.ErrInternal("签发运行态访问凭证失败"))
		return
	}

	h.deps.Cache.Visits().Record(link.ID, clientIP, time.Now().UTC())

	response.WriteOK(c, gin.H{
		"runtimeToken": rtToken,
		"expiresAt":    exp.UTC().Format(time.RFC3339),
		"entrySceneId": sc.ID,
		"sceneName":    sc.Name,
		"category":     sc.Category,
		"mode":         sc.Mode,
		"allowControl": link.AllowControl,
	})
}

// RefreshHandler handles POST /api/runtime/v1/refresh for long-running unattended wallboards.
func (h *Handler) RefreshHandler(c *gin.Context) {
	claims := guard.ClaimsFromContext(c)
	if claims == nil {
		response.WriteError(c, response.ErrForbidden("访问被拒绝：会话无效"))
		return
	}
	link := h.deps.Cache.GetLinkByID(claims.LinkID)
	if link == nil || !link.Enabled {
		response.WriteError(c, response.ErrForbidden("访问被拒绝：发布链接已停用"))
		return
	}
	rtToken, exp, err := h.signer.IssueToken(link)
	if err != nil {
		response.WriteError(c, response.ErrInternal("续期运行态访问凭证失败"))
		return
	}
	response.WriteOK(c, gin.H{
		"runtimeToken": rtToken,
		"expiresAt":    exp.UTC().Format(time.RFC3339),
		"allowControl": link.AllowControl,
	})
}
