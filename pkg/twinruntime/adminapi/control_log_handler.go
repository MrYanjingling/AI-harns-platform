package adminapi

import (
	"encoding/json"
	"fmt"
	"strings"
	"time"

	"github.com/gin-gonic/gin"

	"harns-platform/pkg/twin/apis"
	"harns-platform/pkg/twin/apis/response"
	"harns-platform/pkg/twin/httpx"
	"harns-platform/pkg/twinruntime/store"
)

type batchControlLogsRequest struct {
	Logs []*store.ControlLog `json:"logs"`
}

func (h *Handler) BatchCreateControlLogsHandler(c *gin.Context) {
	var req batchControlLogsRequest
	if !httpx.BindJSON(c, &req) {
		return
	}
	if len(req.Logs) == 0 {
		response.WriteError(c, response.ErrBadRequest("logs 不能为空"))
		return
	}
	if len(req.Logs) > 1000 {
		response.WriteError(c, response.ErrBadRequest("单次最多写入 1000 条控制记录"))
		return
	}
	created, err := h.deps.ControlLogSvc.BatchCreate(c.Request.Context(), req.Logs)
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, gin.H{"created": created})
}

func parseControlLogTime(raw string) (*time.Time, error) {
	raw = strings.TrimSpace(raw)
	if raw == "" {
		return nil, nil
	}
	for _, layout := range []string{time.RFC3339Nano, time.RFC3339, "2006-01-02 15:04:05", "2006-01-02"} {
		if t, err := time.Parse(layout, raw); err == nil {
			return &t, nil
		}
	}
	return nil, fmt.Errorf("时间格式无效: %s", raw)
}

func (h *Handler) ListControlLogsHandler(c *gin.Context) {
	var q store.ControlLogListQuery
	if err := c.ShouldBindQuery(&q); err != nil {
		response.WriteError(c, response.ErrBadRequest("查询参数格式错误"))
		return
	}
	start, err := parseControlLogTime(c.Query("startTime"))
	if err != nil {
		response.WriteError(c, response.ErrBadRequest(err.Error()))
		return
	}
	end, err := parseControlLogTime(c.Query("endTime"))
	if err != nil {
		response.WriteError(c, response.ErrBadRequest(err.Error()))
		return
	}
	q.CreatedAfter = start
	q.CreatedBefore = end
	items, total, err := h.deps.ControlLogSvc.List(c.Request.Context(), q)
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, apis.NewPageResult(items, total, q.PageQuery))
}

func (h *Handler) StreamControlLogsHandler(c *gin.Context) {
	flusher := c.Writer
	ch, unsubscribe := h.deps.ControlLogSvc.Subscribe()
	defer unsubscribe()

	c.Header("Content-Type", "text/event-stream")
	c.Header("Cache-Control", "no-cache")
	c.Header("Connection", "keep-alive")
	c.Header("X-Accel-Buffering", "no")
	c.Status(200)
	flusher.Flush()

	ticker := time.NewTicker(15 * time.Second)
	defer ticker.Stop()
	ctx := c.Request.Context()
	for {
		select {
		case <-ctx.Done():
			return
		case item, ok := <-ch:
			if !ok {
				return
			}
			payload, err := json.Marshal(item)
			if err != nil {
				continue
			}
			if _, err := fmt.Fprintf(flusher, "event: created\ndata: %s\n\n", payload); err != nil {
				return
			}
			flusher.Flush()
		case <-ticker.C:
			if _, err := fmt.Fprint(flusher, ": ping\n\n"); err != nil {
				return
			}
			flusher.Flush()
		}
	}
}
