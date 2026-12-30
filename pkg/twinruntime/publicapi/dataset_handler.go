package publicapi

import (
	"strings"

	"github.com/gin-gonic/gin"

	"harns-platform/pkg/twin/apis/response"
	"harns-platform/pkg/twin/dataset"
	"harns-platform/pkg/twin/httpx"
	"harns-platform/pkg/twinruntime/guard"
)

type executeDatasetRequest struct {
	Params    map[string]string `json:"params"`
	IsControl bool              `json:"isControl"`
}

// GetDatasetMetaHandler handles GET /api/runtime/v1/datasets/:datasetId/meta.
// Returns slim runtime dataset metadata (type, dataShape, refreshIntervalMs, fieldsSchema)
// without exposing SQL/HTTP/Redis `queryConfig` or `datasourceId`.
func (h *Handler) GetDatasetMetaHandler(c *gin.Context) {
	claims := guard.ClaimsFromContext(c)
	datasetID := strings.TrimSpace(c.Param("datasetId"))
	closure := h.deps.Cache.GetClosure(claims.EntrySceneID)
	if closure == nil || !closure.AllowsDataset(datasetID) {
		response.WriteError(c, response.ErrForbidden("该数据集不在当前场景授权白名单内"))
		return
	}

	d, err := h.deps.DatasetSvc.GetByID(c.Request.Context(), datasetID)
	if err != nil {
		response.WriteError(c, err)
		return
	}
	fields := d.FieldsSchema
	if fields == nil {
		fields = []dataset.FieldSchema{}
	}
	response.WriteOK(c, gin.H{
		"id":                d.ID,
		"name":              d.Name,
		"type":              d.Type,
		"purpose":           d.Purpose,
		"dataShape":         d.DataShape,
		"refreshIntervalMs": d.RefreshIntervalMs,
		"status":            d.Status,
		"fieldsSchema":      fields,
	})
}

// ListDatasetDevicesHandler handles GET /api/runtime/v1/datasets/:datasetId/devices.
func (h *Handler) ListDatasetDevicesHandler(c *gin.Context) {
	claims := guard.ClaimsFromContext(c)
	datasetID := strings.TrimSpace(c.Param("datasetId"))
	closure := h.deps.Cache.GetClosure(claims.EntrySceneID)
	if closure == nil || !closure.AllowsDataset(datasetID) {
		response.WriteError(c, response.ErrForbidden("该数据集不在当前场景授权白名单内"))
		return
	}
	items, err := h.deps.DatasetSvc.ListDatasetDevices(c.Request.Context(), datasetID, c.Query("keyword"))
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, gin.H{
		"total": len(items),
		"list":  items,
	})
}

// ExecuteDatasetHandler handles POST /api/runtime/v1/datasets/:datasetId/execute.
// Executes pull/polling datasets (HTTP, SQL, Redis) and HTTP reverse-control queries under strict whitelist checks.
func (h *Handler) ExecuteDatasetHandler(c *gin.Context) {
	claims := guard.ClaimsFromContext(c)
	datasetID := strings.TrimSpace(c.Param("datasetId"))
	closure := h.deps.Cache.GetClosure(claims.EntrySceneID)
	if closure == nil || !closure.AllowsDataset(datasetID) {
		response.WriteError(c, response.ErrForbidden("该数据集不在当前场景授权白名单内"))
		return
	}

	var req executeDatasetRequest
	if c.Request.ContentLength > 0 {
		if !httpx.BindJSON(c, &req) {
			return
		}
	}

	ctrlHdr := strings.ToLower(strings.TrimSpace(c.GetHeader("X-Runtime-Control")))
	isControlCall := req.IsControl || ctrlHdr == "1" || ctrlHdr == "true" || closure.HasHTTPControlTarget(datasetID)
	if isControlCall {
		if !claims.AllowControl {
			response.WriteError(c, response.ErrForbidden("当前发布链接已禁用反控下发权限"))
			return
		}
		if !closure.AllowsControl(datasetID, nil, true) {
			response.WriteError(c, response.ErrForbidden("该数据集未在场景反控目标白名单中"))
			return
		}
	}

	res, err := h.deps.DatasetSvc.TestByID(c.Request.Context(), datasetID, dataset.TestByIDRequest{
		Params:     req.Params,
		SyncSchema: false,
	}, "runtime:"+claims.PublishCode)
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, res)
}

// ControlDatasetHandler handles POST /api/runtime/v1/datasets/:datasetId/control.
func (h *Handler) ControlDatasetHandler(c *gin.Context) {
	claims := guard.ClaimsFromContext(c)
	if !claims.AllowControl {
		response.WriteError(c, response.ErrForbidden("当前发布链接已禁用反控下发权限"))
		return
	}
	datasetID := strings.TrimSpace(c.Param("datasetId"))
	closure := h.deps.Cache.GetClosure(claims.EntrySceneID)
	if closure == nil || !closure.AllowsDataset(datasetID) {
		response.WriteError(c, response.ErrForbidden("该数据集不在当前场景授权白名单内"))
		return
	}

	var req dataset.ControlRequest
	if !httpx.BindJSON(c, &req) {
		return
	}
	varNames := make([]string, 0, len(req.Actions))
	for _, act := range req.Actions {
		if strings.TrimSpace(act.Name) != "" {
			varNames = append(varNames, strings.TrimSpace(act.Name))
		}
	}
	if !closure.AllowsControl(datasetID, varNames, false) {
		response.WriteError(c, response.ErrForbidden("反控点位不在当前场景授权白名单内"))
		return
	}

	res, err := h.deps.DatasetSvc.ControlByID(c.Request.Context(), datasetID, req, "runtime:"+claims.PublishCode)
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, res)
}
