package dataset

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"strings"

	"github.com/oklog/ulid/v2"

	"harns-platform/pkg/twin/apis/response"
	"harns-platform/pkg/twin/sqlcompat"
)

// Store defines persistence operations for the `dataset` and `dataset_field` tables.
type Store interface {
	List(ctx context.Context, q ListQuery) ([]*Dataset, int64, error)
	GetByID(ctx context.Context, id string) (*Dataset, error)
	Exists(ctx context.Context, id string) (bool, error)
	GetByCollectionRef(ctx context.Context, datasourceID, collectionID string) (*Dataset, error)
	GetByThingModelRef(ctx context.Context, datasourceID, thingModelID string) (*Dataset, error)
	GetFields(ctx context.Context, datasetID string) ([]FieldSchema, error)
	Create(ctx context.Context, ds *Dataset) error
	Update(ctx context.Context, ds *Dataset) error
	ReplaceFields(ctx context.Context, datasetID string, fields []FieldSchema) error
	UpdateStatus(ctx context.Context, id string, status int, updatedBy string) error
	UpdateSchema(ctx context.Context, id, dataShape string, fields []FieldSchema, updatedBy string) error
	Delete(ctx context.Context, id string) error
	BatchDelete(ctx context.Context, ids []string) (int64, error)
}

// MySQLStore implements Store backed by MySQL or SQLite.
type MySQLStore struct {
	db      *sql.DB
	dialect string
}

func NewMySQLStore(db *sql.DB) *MySQLStore {
	return &MySQLStore{db: db, dialect: "mysql"}
}

// NewSQLiteStore returns a SQLite-compatible dataset Store (uses json_extract and omits FOR UPDATE).
func NewSQLiteStore(db *sql.DB) *MySQLStore {
	return &MySQLStore{db: db, dialect: "sqlite"}
}

const selectColumns = "SELECT `id`, `datasource_id`, `name`, `type`, `purpose`, `data_shape`, `refresh_interval_ms`, `status`, `query_config`, (SELECT COUNT(*) FROM `dataset_field` `df` WHERE `df`.`dataset_id` = `dataset`.`id`) AS `field_count`, IFNULL(`description`, ''), `created_by`, `updated_by`, `created_at`, `updated_at` FROM `dataset`"

const fieldSelectColumns = "SELECT `dataset_id`, `field_key`, `field_name`, `value_type`, IFNULL(`raw_data_type`, ''), IFNULL(`access_mode`, ''), `writable`, IFNULL(`unit`, ''), `sample_value` FROM `dataset_field`"

func scanDataset(scanner interface{ Scan(dest ...any) error }) (*Dataset, error) {
	var d Dataset
	var rawQuery []byte
	var rawCreated, rawUpdated any
	if err := scanner.Scan(
		&d.ID,
		&d.DatasourceID,
		&d.Name,
		&d.Type,
		&d.Purpose,
		&d.DataShape,
		&d.RefreshIntervalMs,
		&d.Status,
		&rawQuery,
		&d.FieldCount,
		&d.Description,
		&d.CreatedBy,
		&d.UpdatedBy,
		&rawCreated,
		&rawUpdated,
	); err != nil {
		return nil, err
	}
	if len(rawQuery) > 0 {
		d.QueryConfig = rawQuery
	} else {
		d.QueryConfig = []byte("{}")
	}
	if t, parseErr := sqlcompat.ParseTime(rawCreated); parseErr == nil {
		d.CreatedAt = t
	}
	if t, parseErr := sqlcompat.ParseTime(rawUpdated); parseErr == nil {
		d.UpdatedAt = t
	}
	d.FieldsSchema = make([]FieldSchema, 0)
	return &d, nil
}

func scanFieldRow(scanner interface{ Scan(dest ...any) error }, datasetID *string) (*FieldSchema, error) {
	var f FieldSchema
	var rawSample sql.NullString
	var writable int
	if err := scanner.Scan(
		datasetID,
		&f.FieldKey,
		&f.FieldName,
		&f.ValueType,
		&f.RawDataType,
		&f.AccessMode,
		&writable,
		&f.Unit,
		&rawSample,
	); err != nil {
		return nil, err
	}
	f.Writable = writable != 0
	if rawSample.Valid && strings.TrimSpace(rawSample.String) != "" {
		_ = json.Unmarshal([]byte(rawSample.String), &f.SampleValue)
	}
	return &f, nil
}

func (s *MySQLStore) GetFields(ctx context.Context, datasetID string) ([]FieldSchema, error) {
	rows, err := s.db.QueryContext(
		ctx,
		fieldSelectColumns+" WHERE `dataset_id` = ? ORDER BY `sort_order`, `id`",
		datasetID,
	)
	if err != nil {
		return nil, response.ErrInternalI18n("dataset.get_failed")
	}
	defer func() { _ = rows.Close() }()
	fields := make([]FieldSchema, 0)
	for rows.Next() {
		var ignoredDatasetID string
		field, scanErr := scanFieldRow(rows, &ignoredDatasetID)
		if scanErr != nil {
			return nil, response.ErrInternalI18n("dataset.get_failed")
		}
		fields = append(fields, *field)
	}
	if err := rows.Err(); err != nil {
		return nil, response.ErrInternalI18n("dataset.get_failed")
	}
	return fields, nil
}

func (s *MySQLStore) attachFields(ctx context.Context, d *Dataset) error {
	fields, err := s.GetFields(ctx, d.ID)
	if err != nil {
		return err
	}
	d.FieldsSchema = fields
	d.FieldCount = len(fields)
	return nil
}

func (s *MySQLStore) loadFieldsForDatasets(ctx context.Context, datasets []*Dataset) error {
	if len(datasets) == 0 {
		return nil
	}
	placeholders := strings.TrimSuffix(strings.Repeat("?,", len(datasets)), ",")
	args := make([]any, len(datasets))
	byID := make(map[string]*Dataset, len(datasets))
	for i, d := range datasets {
		args[i] = d.ID
		byID[d.ID] = d
		d.FieldsSchema = make([]FieldSchema, 0)
	}
	rows, err := s.db.QueryContext(
		ctx,
		fieldSelectColumns+" WHERE `dataset_id` IN ("+placeholders+") ORDER BY `dataset_id`, `sort_order`, `id`",
		args...,
	)
	if err != nil {
		return response.ErrInternalI18n("dataset.list_failed")
	}
	defer func() { _ = rows.Close() }()
	for rows.Next() {
		var datasetID string
		field, scanErr := scanFieldRow(rows, &datasetID)
		if scanErr != nil {
			return response.ErrInternalI18n("dataset.list_failed")
		}
		if d, ok := byID[datasetID]; ok {
			d.FieldsSchema = append(d.FieldsSchema, *field)
		}
	}
	if err := rows.Err(); err != nil {
		return response.ErrInternalI18n("dataset.list_failed")
	}
	return nil
}

func (s *MySQLStore) List(ctx context.Context, q ListQuery) ([]*Dataset, int64, error) {
	where := "WHERE 1=1"
	var args []any
	if kw := strings.TrimSpace(q.Keyword); kw != "" {
		where += " AND (`name` LIKE ? OR `description` LIKE ?)"
		like := "%" + kw + "%"
		args = append(args, like, like)
	}
	if dsID := strings.TrimSpace(q.DatasourceID); dsID != "" {
		where += " AND `datasource_id` = ?"
		args = append(args, dsID)
	}
	if t := strings.TrimSpace(q.Type); t != "" {
		where += " AND `type` = ?"
		args = append(args, t)
	}
	if st := strings.TrimSpace(q.Status); st != "" {
		where += " AND `status` = ?"
		args = append(args, st)
	}

	var total int64
	if err := s.db.QueryRowContext(ctx, "SELECT COUNT(*) FROM `dataset` "+where, args...).Scan(&total); err != nil {
		return nil, 0, response.ErrInternalI18n("dataset.count_failed")
	}

	query := selectColumns + " " + where + " ORDER BY `updated_at` DESC, `id` DESC"
	if !q.IsAll() {
		query += " LIMIT ? OFFSET ?"
		args = append(args, q.Limit(), q.Offset())
	}
	rows, err := s.db.QueryContext(ctx, query, args...)
	if err != nil {
		return nil, 0, response.ErrInternalI18n("dataset.list_failed")
	}
	defer func() { _ = rows.Close() }()

	items := make([]*Dataset, 0)
	for rows.Next() {
		d, err := scanDataset(rows)
		if err != nil {
			return nil, 0, response.ErrInternalI18n("dataset.list_failed")
		}
		items = append(items, d)
	}
	if err := rows.Err(); err != nil {
		return nil, 0, response.ErrInternalI18n("dataset.list_failed")
	}
	if q.IncludeFields {
		if err := s.loadFieldsForDatasets(ctx, items); err != nil {
			return nil, 0, err
		}
	}
	return items, total, nil
}

func (s *MySQLStore) GetByID(ctx context.Context, id string) (*Dataset, error) {
	row := s.db.QueryRowContext(ctx, selectColumns+" WHERE `id` = ?", id)
	d, err := scanDataset(row)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, response.ErrNotFoundI18n("dataset.not_found")
	}
	if err != nil {
		return nil, response.ErrInternalI18n("dataset.get_failed")
	}
	if err := s.attachFields(ctx, d); err != nil {
		return nil, err
	}
	return d, nil
}

func (s *MySQLStore) Exists(ctx context.Context, id string) (bool, error) {
	var count int
	if err := s.db.QueryRowContext(ctx, "SELECT COUNT(*) FROM `dataset` WHERE `id` = ?", id).Scan(&count); err != nil {
		return false, response.ErrInternalI18n("dataset.get_failed")
	}
	return count > 0, nil
}

// GetByCollectionRef looks up a dataset by its harnsGateway collection channel.
func (s *MySQLStore) GetByCollectionRef(ctx context.Context, datasourceID, collectionID string) (*Dataset, error) {
	jsonCond := "JSON_UNQUOTE(JSON_EXTRACT(`query_config`, '$.collectionId')) = ?"
	if s.dialect == "sqlite" {
		jsonCond = "json_extract(`query_config`, '$.collectionId') = ?"
	}
	row := s.db.QueryRowContext(ctx,
		selectColumns+" WHERE `datasource_id` = ? AND "+jsonCond+" LIMIT 1",
		datasourceID, collectionID)
	d, err := scanDataset(row)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, response.ErrInternalI18n("dataset.get_failed")
	}
	if err := s.attachFields(ctx, d); err != nil {
		return nil, err
	}
	return d, nil
}

// GetByThingModelRef looks up a dataset by its harnsIot ThingModel ID stored in query_config.thingModelId.
func (s *MySQLStore) GetByThingModelRef(ctx context.Context, datasourceID, thingModelID string) (*Dataset, error) {
	jsonCond := "JSON_UNQUOTE(JSON_EXTRACT(`query_config`, '$.thingModelId')) = ?"
	if s.dialect == "sqlite" {
		jsonCond = "json_extract(`query_config`, '$.thingModelId') = ?"
	}
	row := s.db.QueryRowContext(ctx,
		selectColumns+" WHERE `datasource_id` = ? AND "+jsonCond+" LIMIT 1",
		datasourceID, thingModelID)
	d, err := scanDataset(row)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, response.ErrInternalI18n("dataset.get_failed")
	}
	if err := s.attachFields(ctx, d); err != nil {
		return nil, err
	}
	return d, nil
}

func nullableText(value string) any {
	if strings.TrimSpace(value) == "" {
		return nil
	}
	return value
}

func sampleValueParam(value any) (any, error) {
	if value == nil {
		return nil, nil
	}
	raw, err := json.Marshal(value)
	if err != nil {
		return nil, err
	}
	return string(raw), nil
}

func replaceFieldsTx(ctx context.Context, tx *sql.Tx, datasetID string, fields []FieldSchema, dialect string) error {
	lockClause := " FOR UPDATE"
	if dialect == "sqlite" {
		lockClause = ""
	}
	rows, err := tx.QueryContext(
		ctx,
		"SELECT `id`, `field_key` FROM `dataset_field` WHERE `dataset_id` = ?"+lockClause,
		datasetID,
	)
	if err != nil {
		return err
	}
	existing := make(map[string]string)
	for rows.Next() {
		var id, key string
		if err := rows.Scan(&id, &key); err != nil {
			_ = rows.Close()
			return err
		}
		existing[key] = id
	}
	if err := rows.Err(); err != nil {
		_ = rows.Close()
		return err
	}
	_ = rows.Close()

	seen := make(map[string]bool, len(fields))
	sortOrder := 0
	for _, f := range fields {
		key := strings.TrimSpace(f.FieldKey)
		if key == "" || seen[key] {
			continue
		}
		seen[key] = true
		fieldName := strings.TrimSpace(f.FieldName)
		if fieldName == "" {
			fieldName = key
		}
		valueType := strings.TrimSpace(f.ValueType)
		if valueType == "" {
			valueType = "string"
		}
		writable := 0
		if f.Writable {
			writable = 1
		}
		sample, err := sampleValueParam(f.SampleValue)
		if err != nil {
			return err
		}
		if id, ok := existing[key]; ok {
			_, err = tx.ExecContext(
				ctx,
				"UPDATE `dataset_field` SET `field_name` = ?, `value_type` = ?, `raw_data_type` = ?, `access_mode` = ?, `writable` = ?, `unit` = ?, `sample_value` = ?, `sort_order` = ? WHERE `id` = ?",
				fieldName,
				valueType,
				nullableText(f.RawDataType),
				nullableText(f.AccessMode),
				writable,
				nullableText(f.Unit),
				sample,
				sortOrder,
				id,
			)
		} else {
			_, err = tx.ExecContext(
				ctx,
				"INSERT INTO `dataset_field` (`id`, `dataset_id`, `field_key`, `field_name`, `value_type`, `raw_data_type`, `access_mode`, `writable`, `unit`, `sample_value`, `sort_order`) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
				ulid.Make().String(),
				datasetID,
				key,
				fieldName,
				valueType,
				nullableText(f.RawDataType),
				nullableText(f.AccessMode),
				writable,
				nullableText(f.Unit),
				sample,
				sortOrder,
			)
		}
		if err != nil {
			return err
		}
		sortOrder++
	}
	for key, id := range existing {
		if seen[key] {
			continue
		}
		if _, err := tx.ExecContext(ctx, "DELETE FROM `dataset_field` WHERE `id` = ?", id); err != nil {
			return err
		}
	}
	return nil
}

func (s *MySQLStore) ReplaceFields(ctx context.Context, datasetID string, fields []FieldSchema) error {
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return response.ErrInternalI18n("dataset.update_schema_failed")
	}
	if err := replaceFieldsTx(ctx, tx, datasetID, fields, s.dialect); err != nil {
		_ = tx.Rollback()
		return response.ErrInternalI18n("dataset.update_schema_failed")
	}
	if err := tx.Commit(); err != nil {
		return response.ErrInternalI18n("dataset.update_schema_failed")
	}
	return nil
}

func (s *MySQLStore) Create(ctx context.Context, d *Dataset) error {
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	_, err = tx.ExecContext(
		ctx,
		"INSERT INTO `dataset` (`id`, `datasource_id`, `name`, `type`, `purpose`, `data_shape`, `refresh_interval_ms`, `status`, `query_config`, `description`, `created_by`, `updated_by`) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
		d.ID, d.DatasourceID, d.Name, d.Type, d.Purpose, d.DataShape, d.RefreshIntervalMs, d.Status, string(d.QueryConfig), d.Description, d.CreatedBy, d.UpdatedBy,
	)
	if err != nil {
		_ = tx.Rollback()
		return err
	}
	if err := replaceFieldsTx(ctx, tx, d.ID, d.FieldsSchema, s.dialect); err != nil {
		_ = tx.Rollback()
		return err
	}
	if err := tx.Commit(); err != nil {
		return err
	}
	d.FieldCount = len(d.FieldsSchema)
	return nil
}

func (s *MySQLStore) Update(ctx context.Context, d *Dataset) error {
	res, err := s.db.ExecContext(
		ctx,
		"UPDATE `dataset` SET `datasource_id` = ?, `name` = ?, `purpose` = ?, `data_shape` = ?, `refresh_interval_ms` = ?, `status` = ?, `query_config` = ?, `description` = ?, `updated_by` = ?, `updated_at` = CURRENT_TIMESTAMP WHERE `id` = ?",
		d.DatasourceID, d.Name, d.Purpose, d.DataShape, d.RefreshIntervalMs, d.Status, string(d.QueryConfig), d.Description, d.UpdatedBy, d.ID,
	)
	if err != nil {
		return err
	}
	// MySQL reports 0 affected rows when the values are unchanged, so verify the
	// row still exists instead of treating a no-op update as not found.
	if affected, _ := res.RowsAffected(); affected == 0 {
		exists, existsErr := s.exists(ctx, d.ID)
		if existsErr != nil {
			return response.ErrInternalI18n("dataset.get_failed")
		}
		if !exists {
			return response.ErrNotFoundI18n("dataset.not_found")
		}
	}
	return nil
}

func (s *MySQLStore) exists(ctx context.Context, id string) (bool, error) {
	var one int
	err := s.db.QueryRowContext(ctx, "SELECT 1 FROM `dataset` WHERE `id` = ?", id).Scan(&one)
	if errors.Is(err, sql.ErrNoRows) {
		return false, nil
	}
	if err != nil {
		return false, err
	}
	return true, nil
}

func (s *MySQLStore) UpdateStatus(ctx context.Context, id string, status int, updatedBy string) error {
	res, err := s.db.ExecContext(
		ctx,
		"UPDATE `dataset` SET `status` = ?, `updated_by` = ?, `updated_at` = CURRENT_TIMESTAMP WHERE `id` = ?",
		status, updatedBy, id,
	)
	if err != nil {
		return response.ErrInternalI18n("dataset.update_status_failed")
	}
	if affected, _ := res.RowsAffected(); affected == 0 {
		return response.ErrNotFoundI18n("dataset.not_found")
	}
	return nil
}

func (s *MySQLStore) UpdateSchema(ctx context.Context, id, dataShape string, fields []FieldSchema, updatedBy string) error {
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return response.ErrInternalI18n("dataset.update_schema_failed")
	}
	if _, err := tx.ExecContext(
		ctx,
		"UPDATE `dataset` SET `data_shape` = ?, `updated_by` = ?, `updated_at` = CURRENT_TIMESTAMP WHERE `id` = ?",
		dataShape, updatedBy, id,
	); err != nil {
		_ = tx.Rollback()
		return response.ErrInternalI18n("dataset.update_schema_failed")
	}
	if err := replaceFieldsTx(ctx, tx, id, fields, s.dialect); err != nil {
		_ = tx.Rollback()
		return response.ErrInternalI18n("dataset.update_schema_failed")
	}
	if err := tx.Commit(); err != nil {
		return response.ErrInternalI18n("dataset.update_schema_failed")
	}
	return nil
}

func (s *MySQLStore) Delete(ctx context.Context, id string) error {
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return response.ErrInternalI18n("dataset.delete_failed")
	}
	if _, err := tx.ExecContext(ctx, "DELETE FROM `dataset_field` WHERE `dataset_id` = ?", id); err != nil {
		_ = tx.Rollback()
		return response.ErrInternalI18n("dataset.delete_failed")
	}
	res, err := tx.ExecContext(ctx, "DELETE FROM `dataset` WHERE `id` = ?", id)
	if err != nil {
		_ = tx.Rollback()
		return response.ErrInternalI18n("dataset.delete_failed")
	}
	if affected, _ := res.RowsAffected(); affected == 0 {
		_ = tx.Rollback()
		return response.ErrNotFoundI18n("dataset.not_found")
	}
	if err := tx.Commit(); err != nil {
		return response.ErrInternalI18n("dataset.delete_failed")
	}
	return nil
}

func (s *MySQLStore) BatchDelete(ctx context.Context, ids []string) (int64, error) {
	if len(ids) == 0 {
		return 0, nil
	}
	placeholders := strings.TrimSuffix(strings.Repeat("?,", len(ids)), ",")
	args := make([]any, len(ids))
	for i, id := range ids {
		args[i] = id
	}
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return 0, response.ErrInternalI18n("dataset.delete_failed")
	}
	if _, err := tx.ExecContext(ctx, "DELETE FROM `dataset_field` WHERE `dataset_id` IN ("+placeholders+")", args...); err != nil {
		_ = tx.Rollback()
		return 0, response.ErrInternalI18n("dataset.delete_failed")
	}
	res, err := tx.ExecContext(ctx, "DELETE FROM `dataset` WHERE `id` IN ("+placeholders+")", args...)
	if err != nil {
		_ = tx.Rollback()
		return 0, response.ErrInternalI18n("dataset.delete_failed")
	}
	affected, _ := res.RowsAffected()
	if err := tx.Commit(); err != nil {
		return 0, response.ErrInternalI18n("dataset.delete_failed")
	}
	return affected, nil
}

func mapMySQLError(err error, dupMsgID string) error {
	if err == nil {
		return nil
	}
	if sqlcompat.IsUniqueViolation(err) {
		return response.ErrConflictI18n(dupMsgID)
	}
	return response.ErrInternalI18n("common.db_error")
}
