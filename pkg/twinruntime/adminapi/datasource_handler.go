package adminapi

import (
	"context"
	"encoding/json"
	"strings"
	"time"

	"github.com/gin-gonic/gin"

	"harns-platform/pkg/twin/apis"
	"harns-platform/pkg/twin/apis/response"
	"harns-platform/pkg/twin/sqlcompat"
	"harns-platform/pkg/twinruntime/store"
)

// SceneRefBrief identifies a runtime scene referencing a datasource or dataset.
type SceneRefBrief struct {
	ID       string `json:"id"`
	Name     string `json:"name"`
	Category string `json:"category"`
}

// ReadOnlyDatasourceItem represents an imported datasource in Runtime's read-only Data Management view.
type ReadOnlyDatasourceItem struct {
	ID                string          `json:"id"`
	Name              string          `json:"name"`
	Type              string          `json:"type"`
	DBType            string          `json:"dbType,omitempty"`
	Status            int             `json:"status"`
	Config            json.RawMessage `json:"config"`
	LastConnectStatus int             `json:"lastConnectStatus"`
	LastConnectError  string          `json:"lastConnectError,omitempty"`
	LastConnectTime   *time.Time      `json:"lastConnectTime,omitempty"`
	Description       string          `json:"description,omitempty"`
	DatasetCount      int             `json:"datasetCount"`
	SceneRefCount     int             `json:"sceneRefCount"`
	SourceUpdatedAt   *time.Time      `json:"sourceUpdatedAt,omitempty"`
	UpdatedAt         time.Time       `json:"updatedAt"`
}

// ReadOnlyDatasourceDetail extends ReadOnlyDatasourceItem with referencing scenes.
type ReadOnlyDatasourceDetail struct {
	ReadOnlyDatasourceItem
	ReferencingScenes []SceneRefBrief `json:"referencingScenes"`
}

type datasourceListQuery struct {
	apis.PageQuery
	Type    string `form:"type"`
	Status  string `form:"status"`
	Keyword string `form:"keyword"`
}

// ListDatasourcesHandler handles GET /api/v1/datasources (read-only).
func (h *Handler) ListDatasourcesHandler(c *gin.Context) {
	var q datasourceListQuery
	if err := c.ShouldBindQuery(&q); err != nil {
		response.WriteError(c, response.ErrBadRequest("查询参数格式错误"))
		return
	}
	q.NormalizeOrAll()

	var where []string
	var args []any
	if t := strings.TrimSpace(q.Type); t != "" {
		where = append(where, "type = ?")
		args = append(args, t)
	}
	if st := strings.TrimSpace(q.Status); st != "" {
		where = append(where, "status = ?")
		args = append(args, st)
	}
	if kw := strings.TrimSpace(q.Keyword); kw != "" {
		like := "%" + kw + "%"
		where = append(where, "(name LIKE ? OR id LIKE ? OR COALESCE(description, '') LIKE ?)")
		args = append(args, like, like, like)
	}
	cond := ""
	if len(where) > 0 {
		cond = " WHERE " + strings.Join(where, " AND ")
	}

	ctx := c.Request.Context()
	db := h.deps.Store.DB()

	var total int64
	if err := db.QueryRowContext(ctx, "SELECT COUNT(*) FROM datasource"+cond, args...).Scan(&total); err != nil {
		response.WriteError(c, err)
		return
	}
	if total == 0 {
		response.WriteOK(c, apis.NewPageResult([]*ReadOnlyDatasourceItem{}, 0, q.PageQuery))
		return
	}

	sqlStr := `SELECT
		id, name, type, COALESCE(db_type, ''), status, config,
		last_connect_status, COALESCE(last_connect_error, ''), last_connect_time,
		COALESCE(description, ''), source_updated_at, updated_at,
		(SELECT COUNT(*) FROM dataset dt WHERE dt.datasource_id = datasource.id) AS dt_cnt,
		(SELECT COUNT(DISTINCT d.scene_id) FROM runtime_scene_dep d WHERE d.dep_type = 'datasource' AND d.dep_id = datasource.id) AS sc_cnt
		FROM datasource` + cond + ` ORDER BY updated_at DESC, id DESC`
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

	items := make([]*ReadOnlyDatasourceItem, 0)
	for rows.Next() {
		item, scanErr := scanReadOnlyDatasource(rows)
		if scanErr != nil {
			response.WriteError(c, scanErr)
			return
		}
		items = append(items, item)
	}
	if err := rows.Err(); err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, apis.NewPageResult(items, total, q.PageQuery))
}

// GetDatasourceHandler handles GET /api/v1/datasources/:dsId (read-only).
func (h *Handler) GetDatasourceHandler(c *gin.Context) {
	dsID := strings.TrimSpace(c.Param("id"))
	ctx := c.Request.Context()
	db := h.deps.Store.DB()

	row := db.QueryRowContext(
		ctx,
		`SELECT
			id, name, type, COALESCE(db_type, ''), status, config,
			last_connect_status, COALESCE(last_connect_error, ''), last_connect_time,
			COALESCE(description, ''), source_updated_at, updated_at,
			(SELECT COUNT(*) FROM dataset dt WHERE dt.datasource_id = datasource.id) AS dt_cnt,
			(SELECT COUNT(DISTINCT d.scene_id) FROM runtime_scene_dep d WHERE d.dep_type = 'datasource' AND d.dep_id = datasource.id) AS sc_cnt
		 FROM datasource WHERE id = ?`,
		dsID,
	)
	item, err := scanReadOnlyDatasource(row)
	if err != nil {
		response.WriteError(c, response.ErrNotFound("数据源不存在"))
		return
	}

	refs, err := h.listReferencingSceneBriefs(ctx, store.DepTypeDatasource, dsID)
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, &ReadOnlyDatasourceDetail{
		ReadOnlyDatasourceItem: *item,
		ReferencingScenes:      refs,
	})
}

func scanReadOnlyDatasource(scanner interface{ Scan(dest ...any) error }) (*ReadOnlyDatasourceItem, error) {
	var (
		item                             ReadOnlyDatasourceItem
		rawCfg                           string
		rawLastTime, rawSrcUpd, rawUpdAt any
	)
	if err := scanner.Scan(
		&item.ID, &item.Name, &item.Type, &item.DBType, &item.Status, &rawCfg,
		&item.LastConnectStatus, &item.LastConnectError, &rawLastTime,
		&item.Description, &rawSrcUpd, &rawUpdAt,
		&item.DatasetCount, &item.SceneRefCount,
	); err != nil {
		return nil, err
	}
	item.Config = json.RawMessage(rawCfg)
	if t, err := sqlcompat.ParseNullTime(rawLastTime); err == nil {
		item.LastConnectTime = t
	}
	if t, err := sqlcompat.ParseNullTime(rawSrcUpd); err == nil {
		item.SourceUpdatedAt = t
	}
	if t, err := sqlcompat.ParseTime(rawUpdAt); err == nil {
		item.UpdatedAt = t
	}
	return &item, nil
}

func (h *Handler) listReferencingSceneBriefs(ctx context.Context, depType, depID string) ([]SceneRefBrief, error) {
	rows, err := h.deps.Store.DB().QueryContext(
		ctx,
		`SELECT d.scene_id, COALESCE(rs.name, d.scene_id), COALESCE(rs.category, 'scada')
		 FROM runtime_scene_dep d
		 LEFT JOIN runtime_scene rs ON rs.id = d.scene_id
		 WHERE d.dep_type = ? AND d.dep_id = ?
		 ORDER BY d.scene_id`,
		depType, depID,
	)
	if err != nil {
		return nil, err
	}
	defer func() { _ = rows.Close() }()
	out := make([]SceneRefBrief, 0)
	for rows.Next() {
		var b SceneRefBrief
		if err := rows.Scan(&b.ID, &b.Name, &b.Category); err != nil {
			return nil, err
		}
		out = append(out, b)
	}
	return out, rows.Err()
}
