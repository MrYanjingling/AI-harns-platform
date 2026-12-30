package store

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"strings"
	"time"

	"github.com/oklog/ulid/v2"

	"harns-platform/pkg/twin/apis/response"
	"harns-platform/pkg/twin/dataset"
	"harns-platform/pkg/twin/datasource"
	"harns-platform/pkg/twin/sqlcompat"
)

const runtimeDatasourceCols = `
	id, name, type, COALESCE(db_type, ''), status, config,
	last_connect_status, COALESCE(last_connect_error, ''), last_connect_time,
	COALESCE(description, ''), local_override, source_updated_at,
	created_by, updated_by, created_at, updated_at
`

func scanRuntimeDatasource(scanner interface{ Scan(dest ...any) error }) (*RuntimeDatasource, error) {
	var (
		ds                                                datasource.Datasource
		rawCfg                                            string
		localOverride                                     int
		rawLastTime, rawSourceUpd, rawCreated, rawUpdated any
	)
	if err := scanner.Scan(
		&ds.ID, &ds.Name, &ds.Type, &ds.DBType, &ds.Status, &rawCfg,
		&ds.LastConnectStatus, &ds.LastConnectError, &rawLastTime,
		&ds.Description, &localOverride, &rawSourceUpd,
		&ds.CreatedBy, &ds.UpdatedBy, &rawCreated, &rawUpdated,
	); err != nil {
		return nil, err
	}
	if strings.TrimSpace(rawCfg) != "" {
		ds.Config = json.RawMessage(rawCfg)
	} else {
		ds.Config = json.RawMessage(`{}`)
	}
	if t, err := sqlcompat.ParseNullTime(rawLastTime); err == nil {
		ds.LastConnectTime = t
	}
	if t, err := sqlcompat.ParseTime(rawCreated); err == nil {
		ds.CreatedAt = t
	}
	if t, err := sqlcompat.ParseTime(rawUpdated); err == nil {
		ds.UpdatedAt = t
	}
	out := &RuntimeDatasource{
		Datasource:    &ds,
		LocalOverride: localOverride != 0,
	}
	if t, err := sqlcompat.ParseNullTime(rawSourceUpd); err == nil {
		out.SourceUpdatedAt = t
	}
	return out, nil
}

// GetRuntimeDatasourceQ fetches a datasource together with `local_override` and `source_updated_at`.
func (s *Store) GetRuntimeDatasourceQ(ctx context.Context, q QueryExec, id string) (*RuntimeDatasource, error) {
	row := q.QueryRowContext(ctx, "SELECT "+runtimeDatasourceCols+" FROM datasource WHERE id = ?", id)
	rds, err := scanRuntimeDatasource(row)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, nil
	}
	return rds, err
}

// GetRuntimeDatasource fetches a runtime datasource by ID, returning 404 APIError if missing.
func (s *Store) GetRuntimeDatasource(ctx context.Context, id string) (*RuntimeDatasource, error) {
	rds, err := s.GetRuntimeDatasourceQ(ctx, s.db, id)
	if err != nil {
		return nil, err
	}
	if rds == nil {
		return nil, response.ErrNotFound("数据源不存在")
	}
	return rds, nil
}

// ListRuntimeDatasourcesByIDs returns runtime datasources matching ids (with sensitive fields intact for internal callers).
func (s *Store) ListRuntimeDatasourcesByIDs(ctx context.Context, ids []string) ([]*RuntimeDatasource, error) {
	if len(ids) == 0 {
		return []*RuntimeDatasource{}, nil
	}
	placeholders := strings.TrimSuffix(strings.Repeat("?,", len(ids)), ",")
	args := make([]any, len(ids))
	for i, id := range ids {
		args[i] = id
	}
	rows, err := s.db.QueryContext(
		ctx,
		"SELECT "+runtimeDatasourceCols+" FROM datasource WHERE id IN ("+placeholders+") ORDER BY name, id",
		args...,
	)
	if err != nil {
		return nil, err
	}
	defer func() { _ = rows.Close() }()
	out := make([]*RuntimeDatasource, 0, len(ids))
	for rows.Next() {
		item, scanErr := scanRuntimeDatasource(rows)
		if scanErr != nil {
			return nil, scanErr
		}
		out = append(out, item)
	}
	return out, rows.Err()
}

// InsertRuntimeDatasourceQ inserts a newly imported datasource row.
func (s *Store) InsertRuntimeDatasourceQ(
	ctx context.Context,
	q QueryExec,
	ds *datasource.Datasource,
	sourceUpdatedAt time.Time,
	operator string,
) error {
	now := time.Now().UTC()
	var dbType any
	if strings.TrimSpace(ds.DBType) != "" {
		dbType = ds.DBType
	}
	cfg := string(ds.Config)
	if strings.TrimSpace(cfg) == "" {
		cfg = "{}"
	}
	var srcTime any
	if !sourceUpdatedAt.IsZero() {
		srcTime = sourceUpdatedAt.UTC()
	}
	status := ds.Status
	if status == 0 {
		status = datasource.StatusEnabled
	}
	_, err := q.ExecContext(
		ctx,
		`INSERT INTO datasource (
			id, name, type, db_type, status, config,
			last_connect_status, last_connect_error, last_connect_time,
			description, local_override, source_updated_at,
			created_by, updated_by, created_at, updated_at
		) VALUES (?, ?, ?, ?, ?, ?, 0, NULL, NULL, ?, 0, ?, ?, ?, ?, ?)`,
		ds.ID, ds.Name, ds.Type, dbType, status, cfg,
		ds.Description, srcTime,
		operator, operator, now, now,
	)
	return err
}

// UpdateRuntimeDatasourceFromBundleQ updates a datasource from an imported bundle and clears `local_override`.
func (s *Store) UpdateRuntimeDatasourceFromBundleQ(
	ctx context.Context,
	q QueryExec,
	ds *datasource.Datasource,
	sourceUpdatedAt time.Time,
	operator string,
) error {
	now := time.Now().UTC()
	var dbType any
	if strings.TrimSpace(ds.DBType) != "" {
		dbType = ds.DBType
	}
	var srcTime any
	if !sourceUpdatedAt.IsZero() {
		srcTime = sourceUpdatedAt.UTC()
	}
	_, err := q.ExecContext(
		ctx,
		`UPDATE datasource SET
			name = ?, type = ?, db_type = ?, status = ?, config = ?,
			description = ?, local_override = 0, source_updated_at = ?,
			updated_by = ?, updated_at = ?
		 WHERE id = ?`,
		ds.Name, ds.Type, dbType, ds.Status, string(ds.Config),
		ds.Description, srcTime,
		operator, now, ds.ID,
	)
	return err
}

// UpdateRuntimeDatasourceMetaOnlyQ updates only name/description while preserving on-site `config` (`local_override = 1`).
func (s *Store) UpdateRuntimeDatasourceMetaOnlyQ(
	ctx context.Context,
	q QueryExec,
	id, name, description, operator string,
) error {
	_, err := q.ExecContext(
		ctx,
		`UPDATE datasource SET name = ?, description = ?, updated_by = ?, updated_at = ? WHERE id = ?`,
		name, description, operator, time.Now().UTC(), id,
	)
	return err
}

// OverrideDatasourceConnection updates on-site datasource `config` and sets `local_override = 1`.
func (s *Store) OverrideDatasourceConnection(
	ctx context.Context,
	id, dbType string,
	cfg json.RawMessage,
	operator string,
) (*RuntimeDatasource, error) {
	var dbTypeVal any
	if strings.TrimSpace(dbType) != "" {
		dbTypeVal = dbType
	}
	res, err := s.db.ExecContext(
		ctx,
		`UPDATE datasource SET
			db_type = ?, config = ?, local_override = 1,
			updated_by = ?, updated_at = ?
		 WHERE id = ?`,
		dbTypeVal, string(cfg), operator, time.Now().UTC(), id,
	)
	if err != nil {
		return nil, err
	}
	if n, _ := res.RowsAffected(); n == 0 {
		if _, getErr := s.GetRuntimeDatasource(ctx, id); getErr != nil {
			return nil, getErr
		}
	}
	return s.GetRuntimeDatasource(ctx, id)
}

// ClearDatasourceOverride resets `local_override = 0` so future bundle imports can update the datasource.
func (s *Store) ClearDatasourceOverride(ctx context.Context, id, operator string) (*RuntimeDatasource, error) {
	res, err := s.db.ExecContext(
		ctx,
		`UPDATE datasource SET local_override = 0, updated_by = ?, updated_at = ? WHERE id = ?`,
		operator, time.Now().UTC(), id,
	)
	if err != nil {
		return nil, err
	}
	if n, _ := res.RowsAffected(); n == 0 {
		if _, getErr := s.GetRuntimeDatasource(ctx, id); getErr != nil {
			return nil, getErr
		}
	}
	return s.GetRuntimeDatasource(ctx, id)
}

// DeleteDatasourceQ deletes a zero-reference orphan datasource inside q.
func (s *Store) DeleteDatasourceQ(ctx context.Context, q QueryExec, id string) error {
	_, err := q.ExecContext(ctx, "DELETE FROM datasource WHERE id = ?", id)
	return err
}

// GetDatasetSourceUpdatedAtQ checks if a dataset exists in runtime and returns its `source_updated_at`.
func (s *Store) GetDatasetSourceUpdatedAtQ(ctx context.Context, q QueryExec, id string) (exists bool, sourceUpdatedAt *time.Time, err error) {
	var rawSourceUpd any
	scanErr := q.QueryRowContext(ctx, "SELECT source_updated_at FROM dataset WHERE id = ?", id).Scan(&rawSourceUpd)
	if errors.Is(scanErr, sql.ErrNoRows) {
		return false, nil, nil
	}
	if scanErr != nil {
		return false, nil, scanErr
	}
	t, _ := sqlcompat.ParseNullTime(rawSourceUpd)
	return true, t, nil
}

// UpsertRuntimeDatasetQ inserts or updates a Dataset and replaces its `dataset_field` rows inside q.
func (s *Store) UpsertRuntimeDatasetQ(
	ctx context.Context,
	q QueryExec,
	dt *dataset.Dataset,
	exists bool,
	operator string,
) error {
	now := time.Now().UTC()
	var srcTime any
	if !dt.UpdatedAt.IsZero() {
		srcTime = dt.UpdatedAt.UTC()
	}
	qCfg := string(dt.QueryConfig)
	if strings.TrimSpace(qCfg) == "" {
		qCfg = "{}"
	}
	shape := strings.TrimSpace(dt.DataShape)
	if shape == "" {
		shape = "object"
	}
	status := dt.Status
	if status == 0 {
		status = dataset.StatusEnabled
	}
	purpose := dt.Purpose
	if purpose <= 0 {
		purpose = 1
	}

	if !exists {
		if _, err := q.ExecContext(
			ctx,
			`INSERT INTO dataset (
				id, datasource_id, name, type, purpose, data_shape, refresh_interval_ms,
				status, query_config, description, source_updated_at,
				created_by, updated_by, created_at, updated_at
			) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
			dt.ID, dt.DatasourceID, dt.Name, dt.Type, purpose, shape, dt.RefreshIntervalMs,
			status, qCfg, dt.Description, srcTime,
			operator, operator, now, now,
		); err != nil {
			return err
		}
	} else {
		if _, err := q.ExecContext(
			ctx,
			`UPDATE dataset SET
				datasource_id = ?, name = ?, type = ?, purpose = ?, data_shape = ?,
				refresh_interval_ms = ?, status = ?, query_config = ?,
				description = ?, source_updated_at = ?, updated_by = ?, updated_at = ?
			 WHERE id = ?`,
			dt.DatasourceID, dt.Name, dt.Type, purpose, shape,
			dt.RefreshIntervalMs, status, qCfg,
			dt.Description, srcTime, operator, now, dt.ID,
		); err != nil {
			return err
		}
		if _, err := q.ExecContext(ctx, "DELETE FROM dataset_field WHERE dataset_id = ?", dt.ID); err != nil {
			return err
		}
	}

	seen := make(map[string]bool, len(dt.FieldsSchema))
	sortOrder := 0
	for _, f := range dt.FieldsSchema {
		key := strings.TrimSpace(f.FieldKey)
		if key == "" || seen[key] {
			continue
		}
		seen[key] = true
		fieldName := strings.TrimSpace(f.FieldName)
		if fieldName == "" {
			fieldName = key
		}
		valType := strings.TrimSpace(f.ValueType)
		if valType == "" {
			valType = "string"
		}
		var sample any
		if f.SampleValue != nil {
			if raw, mErr := json.Marshal(f.SampleValue); mErr == nil {
				sample = string(raw)
			}
		}
		if _, err := q.ExecContext(
			ctx,
			`INSERT INTO dataset_field (
				id, dataset_id, field_key, field_name, value_type,
				raw_data_type, access_mode, writable, unit, sample_value, sort_order
			) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
			ulid.Make().String(), dt.ID, key, fieldName, valType,
			nilIfBlank(f.RawDataType), nilIfBlank(f.AccessMode), boolToInt(f.Writable),
			nilIfBlank(f.Unit), sample, sortOrder,
		); err != nil {
			return err
		}
		sortOrder++
	}
	return nil
}

// DeleteDatasetQ deletes a zero-reference orphan dataset and its fields inside q.
func (s *Store) DeleteDatasetQ(ctx context.Context, q QueryExec, id string) error {
	if _, err := q.ExecContext(ctx, "DELETE FROM dataset_field WHERE dataset_id = ?", id); err != nil {
		return err
	}
	_, err := q.ExecContext(ctx, "DELETE FROM dataset WHERE id = ?", id)
	return err
}

func nilIfBlank(v string) any {
	if strings.TrimSpace(v) == "" {
		return nil
	}
	return v
}
