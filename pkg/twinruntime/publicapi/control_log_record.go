package publicapi

import (
	"context"
	"time"

	"harns-platform/pkg/twin/dataset"
	"harns-platform/pkg/twinruntime/controllog"
	"harns-platform/pkg/twinruntime/guard"
)

func (h *Handler) recordControlAttempt(
	ctx context.Context,
	claims *guard.RuntimeClaims,
	datasetID string,
	sessionID string,
	clientIP string,
	userAgent string,
	actions []dataset.ControlActionItem,
	err error,
	duration time.Duration,
) {
	if h.deps.ControlLogSvc == nil {
		return
	}
	sceneID := ""
	linkID := ""
	if claims != nil {
		sceneID = claims.EntrySceneID
		linkID = claims.LinkID
	}
	h.deps.ControlLogSvc.Record(ctx, controllog.RecordInput{
		SceneID:      sceneID,
		DatasetID:    datasetID,
		Actions:      actions,
		ResultStatus: controllog.StatusForError(err),
		ErrorMessage: controllog.ErrorMessage(err),
		LinkID:       linkID,
		SessionID:    sessionID,
		ClientIP:     clientIP,
		UserAgent:    userAgent,
		DurationMs:   duration.Milliseconds(),
	})
}
