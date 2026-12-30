package adminapi

import (
	"encoding/json"
	"strings"
	"time"

	"github.com/gin-gonic/gin"

	"harns-platform/pkg/twin/apis"
	"harns-platform/pkg/twin/apis/response"
	"harns-platform/pkg/twin/dataset"
	"harns-platform/pkg/twin/sqlcompat"
	"harns-platform/pkg/twinruntime/store"
)

// ReadOnlyDatasetItem represents an imported dataset row in Runtime's read-only Data Management view.
type ReadOnlyDatasetItem struct {
	ID                string                `json:"id"`
	DatasourceID      string                `json:"datasourceId"`
	DatasourceName    string                `json:"datasourceName"`
	Name              string                `json:"name"`
	Type              string                `json:"type"`
	Purpose           int                   `json:"purpose"`
	DataShape         string                `json:"dataShape"`
	RefreshIntervalMs int                   `json:"refreshIntervalMs"`
	Status            int                   `json:"status"`
	FieldCount        int                   `json:"fieldCount"`
	SceneRefCount     int                   `json:"sceneRefCount"`
	Description       string                `json:"description,omitempty"`
	QueryConfig       json.RawMessage       `json:"queryConfig,omitempty"`
	FieldsSchema      []dataset.FieldSchema `json:"fieldsSchema,omitempty"`
	SourceUpdatedAt   *time.Time            `json:"sourceUpdatedAt,omitempty"`
	UpdatedAt         time.Time             `json:"updatedAt"`
}

// ReadOnlyDatasetDetail provides full read-only inspection of a dataset's query config, fields, and referencing scenes.
type ReadOnlyDatasetDetail struct {
	ReadOnlyDatasetItem
	QueryConfig       json.RawMessage       `json:"queryConfig"`
	FieldsSchema      []dataset.FieldSchema `json:"fieldsSchema"`
	ReferencingScenes []SceneRefBrief       `json:"referencingScenes"`
}

type datasetListQuery struct {
	apis.PageQuery
	DatasourceID  string `form:"datasourceId"`
	Type          string `form:"type"`
	Purpose       string `form:"purpose"`
	Status        string `form:"status"`
	Keyword       string `form:"keyword"`
	IncludeFields bool   `form:"includeFields"`
}

// ListDatasetsHandler handles GET /api/v1/datasets (read-only).
func (h *Handler) ListDatasetsHandler(c *gin.Context) {
	var q datasetListQuery
	if err := c.ShouldBindQuery(&q); err != nil {
		response.WriteError(c, response.ErrBadRequest("查询参数格式错误"))
		return
	}
	q.NormalizeOrAll()

	var where []string
	var args []any
	if dsID := strings.TrimSpace(q.DatasourceID); dsID != "" {
		where = append(where, "dt.datasource_id = ?")
		args = append(args, dsID)
	}
	if t := strings.TrimSpace(q.Type); t != "" {
		where = append(where, "dt.type = ?")
		args = append(args, t)
	}
	if p := strings.TrimSpace(q.Purpose); p != "" {
		where = append(where, "dt.purpose = ?")
		args = append(args, p)
	}
	if st := strings.TrimSpace(q.Status); st != "" {
		where = append(where, "dt.status = ?")
		args = append(args, st)
	}
	if kw := strings.TrimSpace(q.Keyword); kw != "" {
		like := "%" + kw + "%"
		where = append(where, "(dt.name LIKE ? OR dt.id LIKE ? OR COALESCE(dt.description, '') LIKE ?)")
		args = append(args, like, like, like)
	}
	cond := ""
	if len(where) > 0 {
		cond = " WHERE " + strings.Join(where, " AND ")
	}

	ctx := c.Request.Context()
	db := h.deps.Store.DB()

	var total int64
	if err := db.QueryRowContext(ctx, "SELECT COUNT(*) FROM dataset dt"+cond, args...).Scan(&total); err != nil {
		response.WriteError(c, err)
		return
	}
	if total == 0 {
		response.WriteOK(c, apis.NewPageResult([]*ReadOnlyDatasetItem{}, 0, q.PageQuery))
		return
	}

	sqlStr := `SELECT
		dt.id, dt.datasource_id, COALESCE(ds.name, dt.datasource_id),
		dt.name, dt.type, dt.purpose, dt.data_shape, dt.refresh_interval_ms, dt.status,
		(SELECT COUNT(*) FROM dataset_field df WHERE df.dataset_id = dt.id) AS field_cnt,
		(SELECT COUNT(DISTINCT d.scene_id) FROM runtime_scene_dep d WHERE d.dep_type = 'dataset' AND d.dep_id = dt.id) AS sc_cnt,
		COALESCE(dt.description, ''), dt.query_config, dt.source_updated_at, dt.updated_at
		FROM dataset dt
		LEFT JOIN datasource ds ON ds.id = dt.datasource_id` + cond + `
		ORDER BY dt.updated_at DESC, dt.id DESC`
	listArgs := append([]any{}, args...)
	if !q.IsAll() {
		sqlStr += " LIMIT ? OFFSET ?"
		listArgs = append(listArgs, q.Limit(), q.Offset())
	}

	rows, err := db.QueryContext(ctx, sqlStr, listArgs...)
	if err != nil {
		response.WriteError(c, err)
		return
	}
	defer func() { _ = rows.Close() }()

	items := make([]*ReadOnlyDatasetItem, 0)
	for rows.Next() {
		var (
			item              ReadOnlyDatasetItem
			rawQuery          string
			rawSrcUpd, rawUpd any
		)
		if err := rows.Scan(
			&item.ID, &item.DatasourceID, &item.DatasourceName,
			&item.Name, &item.Type, &item.Purpose, &item.DataShape, &item.RefreshIntervalMs, &item.Status,
			&item.FieldCount, &item.SceneRefCount,
			&item.Description, &rawQuery, &rawSrcUpd, &rawUpd,
		); err != nil {
			response.WriteError(c, err)
			return
		}
		if strings.TrimSpace(rawQuery) != "" {
			item.QueryConfig = json.RawMessage(rawQuery)
		}
		if t, err := sqlcompat.ParseNullTime(rawSrcUpd); err == nil {
			item.SourceUpdatedAt = t
		}
		if t, err := sqlcompat.ParseTime(rawUpd); err == nil {
			item.UpdatedAt = t
		}
		items = append(items, &item)
	}
	if err := rows.Err(); err != nil {
		response.WriteError(c, err)
		return
	}
	if q.IncludeFields && h.deps.DatasetSvc != nil {
		for _, item := range items {
			if detail, getErr := h.deps.DatasetSvc.GetByID(ctx, item.ID); getErr == nil && detail != nil {
				if detail.FieldsSchema != nil {
					item.FieldsSchema = detail.FieldsSchema
				} else {
					item.FieldsSchema = []dataset.FieldSchema{}
				}
			}
		}
	}
	response.WriteOK(c, apis.NewPageResult(items, total, q.PageQuery))
}

// GetDatasetHandler handles GET /api/v1/datasets/:datasetId (read-only).
func (h *Handler) GetDatasetHandler(c *gin.Context) {
	datasetID := strings.TrimSpace(c.Param("id"))
	ctx := c.Request.Context()

	d, err := h.deps.DatasetSvc.GetByID(ctx, datasetID)
	if err != nil {
		response.WriteError(c, err)
		return
	}

	var dsName string
	var rawSrcUpd any
	_ = h.deps.Store.DB().QueryRowContext(
		ctx,
		`SELECT COALESCE(ds.name, dt.datasource_id), dt.source_updated_at
		 FROM dataset dt
		 LEFT JOIN datasource ds ON ds.id = dt.datasource_id
		 WHERE dt.id = ?`,
		datasetID,
	).Scan(&dsName, &rawSrcUpd)
	if dsName == "" {
		dsName = d.DatasourceID
	}
	srcUpd, _ := sqlcompat.ParseNullTime(rawSrcUpd)

	refs, err := h.listReferencingSceneBriefs(ctx, store.DepTypeDataset, datasetID)
	if err != nil {
		response.WriteError(c, err)
		return
	}

	fields := d.FieldsSchema
	if fields == nil {
		fields = []dataset.FieldSchema{}
	}
	qCfg := d.QueryConfig
	if len(qCfg) == 0 {
		qCfg = json.RawMessage(`{}`)
	}

	response.WriteOK(c, &ReadOnlyDatasetDetail{
		ReadOnlyDatasetItem: ReadOnlyDatasetItem{
			ID:                d.ID,
			DatasourceID:      d.DatasourceID,
			DatasourceName:    dsName,
			Name:              d.Name,
			Type:              d.Type,
			Purpose:           d.Purpose,
			DataShape:         d.DataShape,
			RefreshIntervalMs: d.RefreshIntervalMs,
			Status:            d.Status,
			FieldCount:        len(fields),
			SceneRefCount:     len(refs),
			Description:       d.Description,
			SourceUpdatedAt:   srcUpd,
			UpdatedAt:         d.UpdatedAt,
		},
		QueryConfig:       qCfg,
		FieldsSchema:      fields,
		ReferencingScenes: refs,
	})
}
