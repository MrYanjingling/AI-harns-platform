package adminapi

import (
	"strings"
	"time"

	"github.com/gin-gonic/gin"

	"harns-platform/pkg/twin/apis/response"
	"harns-platform/pkg/twin/httpx"
	"harns-platform/pkg/twinruntime/guard"
	"harns-platform/pkg/twinruntime/store"
)

type upsertLinkRequest struct {
	Name         string     `json:"name"`
	AuthMode     string     `json:"authMode"`
	IPWhitelist  string     `json:"ipWhitelist"`
	AllowControl bool       `json:"allowControl"`
	ExpiresAt    *time.Time `json:"expiresAt"`
	Enabled      *bool      `json:"enabled"`
}

type updateLinkStatusRequest struct {
	Enabled bool `json:"enabled"`
}

// ListSceneLinksHandler handles GET /api/v1/scenes/:id/links.
func (h *Handler) ListSceneLinksHandler(c *gin.Context) {
	sceneID := strings.TrimSpace(c.Param("id"))
	if _, err := h.deps.Store.GetScene(c.Request.Context(), sceneID); err != nil {
		response.WriteError(c, err)
		return
	}
	links, err := h.deps.Store.ListLinksByScene(c.Request.Context(), sceneID)
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, links)
}

// CreateSceneLinkHandler handles POST /api/v1/scenes/:id/links.
func (h *Handler) CreateSceneLinkHandler(c *gin.Context) {
	sceneID := strings.TrimSpace(c.Param("id"))
	if _, err := h.deps.Store.GetScene(c.Request.Context(), sceneID); err != nil {
		response.WriteError(c, err)
		return
	}
	var req upsertLinkRequest
	if !httpx.BindJSON(c, &req) {
		return
	}
	name := strings.TrimSpace(req.Name)
	if name == "" {
		name = "默认访问链接"
	}
	authMode := strings.TrimSpace(req.AuthMode)
	if authMode == "" {
		authMode = store.AuthModePublic
	}
	if authMode != store.AuthModePublic && authMode != store.AuthModeAccessToken {
		response.WriteError(c, response.ErrBadRequest("authMode 仅支持 public 或 accessToken"))
		return
	}
	normWhitelist, err := guard.ValidateIPWhitelist(req.IPWhitelist)
	if err != nil {
		response.WriteError(c, response.ErrBadRequest(err.Error()))
		return
	}
	enabled := true
	if req.Enabled != nil {
		enabled = *req.Enabled
	}
	op := operatorFromContext(c)
	link := &store.PublishLink{
		SceneID:      sceneID,
		Name:         name,
		AuthMode:     authMode,
		IPWhitelist:  normWhitelist,
		AllowControl: req.AllowControl,
		ExpiresAt:    req.ExpiresAt,
		Enabled:      enabled,
		CreatedBy:    op,
		UpdatedBy:    op,
	}
	if err := h.deps.Store.CreateLink(c.Request.Context(), link); err != nil {
		response.WriteError(c, err)
		return
	}
	if err := h.deps.Cache.Reload(c.Request.Context()); err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, link)
}

// UpdateLinkHandler handles PUT /api/v1/links/:linkId.
func (h *Handler) UpdateLinkHandler(c *gin.Context) {
	linkID := strings.TrimSpace(c.Param("linkId"))
	existing, err := h.deps.Store.GetLinkByID(c.Request.Context(), linkID)
	if err != nil {
		response.WriteError(c, err)
		return
	}
	var req upsertLinkRequest
	if !httpx.BindJSON(c, &req) {
		return
	}
	name := strings.TrimSpace(req.Name)
	if name == "" {
		name = existing.Name
	}
	authMode := strings.TrimSpace(req.AuthMode)
	if authMode == "" {
		authMode = existing.AuthMode
	}
	if authMode != store.AuthModePublic && authMode != store.AuthModeAccessToken {
		response.WriteError(c, response.ErrBadRequest("authMode 仅支持 public 或 accessToken"))
		return
	}
	normWhitelist, err := guard.ValidateIPWhitelist(req.IPWhitelist)
	if err != nil {
		response.WriteError(c, response.ErrBadRequest(err.Error()))
		return
	}
	enabled := existing.Enabled
	if req.Enabled != nil {
		enabled = *req.Enabled
	}
	updated, err := h.deps.Store.UpdateLink(c.Request.Context(), &store.PublishLink{
		ID:           linkID,
		Name:         name,
		AuthMode:     authMode,
		IPWhitelist:  normWhitelist,
		AllowControl: req.AllowControl,
		ExpiresAt:    req.ExpiresAt,
		Enabled:      enabled,
		UpdatedBy:    operatorFromContext(c),
	})
	if err != nil {
		response.WriteError(c, err)
		return
	}
	if err := h.deps.Cache.Reload(c.Request.Context()); err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, updated)
}

// UpdateLinkStatusHandler handles PATCH /api/v1/links/:linkId/status.
func (h *Handler) UpdateLinkStatusHandler(c *gin.Context) {
	linkID := strings.TrimSpace(c.Param("linkId"))
	var req updateLinkStatusRequest
	if !httpx.BindJSON(c, &req) {
		return
	}
	updated, err := h.deps.Store.UpdateLinkStatus(c.Request.Context(), linkID, req.Enabled, operatorFromContext(c))
	if err != nil {
		response.WriteError(c, err)
		return
	}
	if err := h.deps.Cache.Reload(c.Request.Context()); err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, updated)
}

// ResetLinkTokenHandler handles POST /api/v1/links/:linkId/reset-token.
func (h *Handler) ResetLinkTokenHandler(c *gin.Context) {
	linkID := strings.TrimSpace(c.Param("linkId"))
	updated, err := h.deps.Store.ResetLinkAccessToken(c.Request.Context(), linkID, operatorFromContext(c))
	if err != nil {
		response.WriteError(c, err)
		return
	}
	if err := h.deps.Cache.Reload(c.Request.Context()); err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, updated)
}

// DeleteLinkHandler handles DELETE /api/v1/links/:linkId.
func (h *Handler) DeleteLinkHandler(c *gin.Context) {
	linkID := strings.TrimSpace(c.Param("linkId"))
	if err := h.deps.Store.DeleteLink(c.Request.Context(), linkID); err != nil {
		response.WriteError(c, err)
		return
	}
	if err := h.deps.Cache.Reload(c.Request.Context()); err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, nil)
}
