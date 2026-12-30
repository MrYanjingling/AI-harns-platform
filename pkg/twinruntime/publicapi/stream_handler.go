package publicapi

import (
	"strings"

	"github.com/gin-gonic/gin"

	"harns-platform/pkg/twin/apis/response"
	"harns-platform/pkg/twin/dataset"
	"harns-platform/pkg/twinruntime/guard"
)

// StreamDatasetHandler handles GET /api/runtime/v1/datasets/:datasetId/stream (WebSocket).
// Enforces dataset whitelist prior to upgrade, and continuously checks live link policyVersion,
// `allowControl`, and per-variable control target whitelists on inbound `control` / `message` frames.
func (h *Handler) StreamDatasetHandler(c *gin.Context) {
	claims := guard.ClaimsFromContext(c)
	rawToken := guard.RawTokenFromContext(c)
	clientIP := c.ClientIP()

	datasetID := strings.TrimSpace(c.Param("datasetId"))
	closure := h.deps.Cache.GetClosure(claims.EntrySceneID)
	if closure == nil || !closure.AllowsDataset(datasetID) {
		response.WriteError(c, response.ErrForbidden("该流式数据集不在当前场景授权白名单内"))
		return
	}

	h.deps.DatasetSvc.ServeStreamWithGuard(c, datasetID, dataset.StreamGuardOptions{
		CheckSession: func() error {
			_, _, _, err := h.signer.ValidateSession(rawToken, clientIP)
			return err
		},
		CheckControl: func(actions []dataset.ControlActionItem, isRawMessage bool) error {
			_, liveLink, _, err := h.signer.ValidateSession(rawToken, clientIP)
			if err != nil {
				return err
			}
			if !liveLink.AllowControl {
				return response.ErrForbidden("当前发布链接已禁用反控下发权限")
			}
			liveClosure := h.deps.Cache.GetClosure(claims.EntrySceneID)
			varNames := make([]string, 0, len(actions))
			for _, act := range actions {
				if trimmed := strings.TrimSpace(act.Name); trimmed != "" {
					varNames = append(varNames, trimmed)
				}
			}
			if liveClosure == nil || !liveClosure.AllowsControl(datasetID, varNames, isRawMessage) {
				return response.ErrForbidden("反控目标或变量未在场景授权白名单内")
			}
			return nil
		},
		OnControlResult: func(actions []dataset.ControlActionItem, sessionID string, accepted int, err error) {
			_ = accepted
			h.recordControlAttempt(c.Request.Context(), claims, datasetID, sessionID, clientIP,
				c.GetHeader("User-Agent"), actions, err, 0)
		},
	})
}
