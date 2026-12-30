package store

import (
	"context"
	"encoding/json"
	"strings"
	"time"

	"harns-platform/pkg/twin/apis"
	"harns-platform/pkg/twin/sqlcompat"
)

// ControlLog records one backend control request.
type ControlLog struct {
	ID              string          `json:"id"`
	SceneID         string          `json:"sceneId"`
	SceneName       string          `json:"sceneName"`
	DatasourceID    string          `json:"datasourceId"`
	DatasourceName  string          `json:"datasourceName"`
	DatasetID       string          `json:"datasetId"`
	DatasetName     string          `json:"datasetName"`
	ActionCount     int             `json:"actionCount"`
	PropertySummary string          `json:"propertySummary"`
	TargetSummary   string          `json:"targetSummary"`
	Actions         json.RawMessage `json:"actions"`
	ResultStatus    string          `json:"resultStatus"`
	ErrorMessage    string          `json:"errorMessage,omitempty"`
	LinkID          string          `json:"linkId"`
	LinkName        string          `json:"linkName"`
	SessionID       string          `json:"sessionId"`
	ClientIP        string          `json:"clientIp"`
	UserAgent       string          `json:"userAgent"`
	CreatedTime     time.Time       `json:"createdTime"`
	DurationMs      int64           `json:"durationMs"`
}

// ControlLogListQuery filters runtime control logs. Omitting page/pageSize returns all rows.
type ControlLogListQuery struct {
	apis.PageQuery
	SceneID       string     `form:"sceneId"`
	DatasourceID  string     `form:"datasourceId"`
	DatasetID     string     `form:"datasetId"`
	LinkID        string     `form:"linkId"`
	SessionID     string     `form:"sessionId"`
	ResultStatus  string     `form:"resultStatus"`
	Keyword       string     `form:"keyword"`
	CreatedAfter  *time.Time `form:"-"`
	CreatedBefore *time.Time `form:"-"`
}

const controlLogCols = `id, scene_id, scene_name, datasource_id, datasource_name,
	dataset_id, dataset_name, action_count, property_summary, target_summary,
	actions_json, result_status, error_message, link_id, link_name,
	session_id, client_ip, user_agent, created_time, duration_ms`

func scanControlLog(scanner interface{ Scan(dest ...any) error }) (*ControlLog, error) {
	var (
		item       ControlLog
		rawActions string
		rawCreated any
	)
	if err := scanner.Scan(
		&item.ID, &item.SceneID, &item.SceneName, &item.DatasourceID, &item.DatasourceName,
		&item.DatasetID, &item.DatasetName, &item.ActionCount, &item.PropertySummary, &item.TargetSummary,
		&rawActions, &item.ResultStatus, &item.ErrorMessage, &item.LinkID, &item.LinkName,
		&item.SessionID, &item.ClientIP, &item.UserAgent, &rawCreated, &item.DurationMs,
	); err != nil {
		return nil, err
	}
	if strings.TrimSpace(rawActions) == "" {
		item.Actions = json.RawMessage(`[]`)
	} else {
		item.Actions = json.RawMessage(rawActions)
	}
	if t, err := sqlcompat.ParseTime(rawCreated); err == nil {
		item.CreatedTime = t
	}
	return &item, nil
}

// BatchCreateControlLogs inserts multiple control log rows in one transaction.
func (s *Store) BatchCreateControlLogs(ctx context.Context, logs []*ControlLog) (int, error) {
	if len(logs) == 0 {
		return 0, nil
	}
	now := time.Now().UTC()
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return 0, err
	}
	defer func() { _ = tx.Rollback() }()
	stmt := "INSERT INTO runtime_control_log (" + controlLogCols + ") VALUES (" +
		strings.TrimSuffix(strings.Repeat("?,", 20), ",") + ")"
	for _, item := range logs {
		if item == nil {
			continue
		}
		if strings.TrimSpace(item.ID) == "" {
			item.ID = apis.NewID()
		}
		if item.CreatedTime.IsZero() {
			item.CreatedTime = now
		}
		if item.ResultStatus == "" {
			item.ResultStatus = "success"
		}
		if len(item.Actions) == 0 {
			item.Actions = json.RawMessage(`[]`)
		}
		if _, err := tx.ExecContext(ctx, stmt,
			item.ID, item.SceneID, item.SceneName, item.DatasourceID, item.DatasourceName,
			item.DatasetID, item.DatasetName, item.ActionCount, item.PropertySummary, item.TargetSummary,
			string(item.Actions), item.ResultStatus, item.ErrorMessage, item.LinkID, item.LinkName,
			item.SessionID, item.ClientIP, item.UserAgent, item.CreatedTime.UTC(), item.DurationMs,
		); err != nil {
			return 0, err
		}
	}
	if err := tx.Commit(); err != nil {
		return 0, err
	}
	return len(logs), nil
}

func (s *Store) ListControlLogs(ctx context.Context, q ControlLogListQuery) ([]*ControlLog, int64, error) {
	q.NormalizeOrAll()
	var where []string
	var args []any
	add := func(clause string, value any) {
		where = append(where, clause)
		args = append(args, value)
	}
	if v := strings.TrimSpace(q.SceneID); v != "" {
		add("scene_id = ?", v)
	}
	if v := strings.TrimSpace(q.DatasourceID); v != "" {
		add("datasource_id = ?", v)
	}
	if v := strings.TrimSpace(q.DatasetID); v != "" {
		add("dataset_id = ?", v)
	}
	if v := strings.TrimSpace(q.LinkID); v != "" {
		add("link_id = ?", v)
	}
	if v := strings.TrimSpace(q.SessionID); v != "" {
		add("session_id = ?", v)
	}
	if v := strings.TrimSpace(q.ResultStatus); v != "" {
		add("result_status = ?", v)
	}
	if v := strings.TrimSpace(q.Keyword); v != "" {
		like := "%" + v + "%"
		where = append(where, "(scene_name LIKE ? OR datasource_name LIKE ? OR dataset_name LIKE ? OR property_summary LIKE ? OR target_summary LIKE ? OR link_name LIKE ? OR session_id LIKE ?)")
		args = append(args, like, like, like, like, like, like, like)
	}
	if q.CreatedAfter != nil {
		add("created_time >= ?", q.CreatedAfter.UTC())
	}
	if q.CreatedBefore != nil {
		add("created_time <= ?", q.CreatedBefore.UTC())
	}
	cond := ""
	if len(where) > 0 {
		cond = " WHERE " + strings.Join(where, " AND ")
	}
	var total int64
	if err := s.db.QueryRowContext(ctx, "SELECT COUNT(*) FROM runtime_control_log"+cond, args...).Scan(&total); err != nil {
		return nil, 0, err
	}
	if total == 0 {
		return []*ControlLog{}, 0, nil
	}
	sqlStr := "SELECT " + controlLogCols + " FROM runtime_control_log" + cond + " ORDER BY created_time DESC, id DESC"
	listArgs := append([]any{}, args...)
	if !q.IsAll() {
		sqlStr += " LIMIT ? OFFSET ?"
		listArgs = append(listArgs, q.Limit(), q.Offset())
	}
	rows, err := s.db.QueryContext(ctx, sqlStr, listArgs...)
	if err != nil {
		return nil, 0, err
	}
	defer func() { _ = rows.Close() }()
	items := make([]*ControlLog, 0)
	for rows.Next() {
		item, scanErr := scanControlLog(rows)
		if scanErr != nil {
			return nil, 0, scanErr
		}
		items = append(items, item)
	}
	return items, total, rows.Err()
}

// DeleteControlLogsBefore removes logs older than cutoff (used by retention rotation only).
func (s *Store) DeleteControlLogsBefore(ctx context.Context, cutoff time.Time) (int64, error) {
	res, err := s.db.ExecContext(ctx, "DELETE FROM runtime_control_log WHERE created_time < ?", cutoff.UTC())
	if err != nil {
		return 0, err
	}
	n, _ := res.RowsAffected()
	return n, nil
}
