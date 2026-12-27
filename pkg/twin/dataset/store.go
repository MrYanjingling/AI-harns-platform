package dataset

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"strings"

	"github.com/go-sql-driver/mysql"

	"harns-platform/pkg/twin/apis/response"
)

// Store defines persistence operations for the `dataset` table.
type Store interface {
	List(ctx context.Context, q ListQuery) ([]*Dataset, int64, error)
	GetByID(ctx context.Context, id string) (*Dataset, error)
	GetByCollectionRef(ctx context.Context, datasourceID, collectionID string) (*Dataset, error)
	GetByThingModelRef(ctx context.Context, datasourceID, thingModelID string) (*Dataset, error)
	Create(ctx context.Context, ds *Dataset) error
	Update(ctx context.Context, ds *Dataset) error
	UpdateStatus(ctx context.Context, id string, status int, updatedBy string) error
	UpdateSchema(ctx context.Context, id, dataShape string, fields []FieldSchema, updatedBy string) error
	Delete(ctx context.Context, id string) error
	BatchDelete(ctx context.Context, ids []string) (int64, error)
}

// MySQLStore implements Store backed by MySQL.
type MySQLStore struct {
	db *sql.DB
}

func NewMySQLStore(db *sql.DB) *MySQLStore {
	return &MySQLStore{db: db}
}

const selectColumns = "SELECT `id`, `datasource_id`, `name`, `type`, `data_shape`, `refresh_interval_ms`, `status`, `query_config`, `fields_schema`, IFNULL(`description`, ''), `created_by`, `updated_by`, `created_at`, `updated_at` FROM `dataset`"

func scanDataset(scanner interface{ Scan(dest ...any) error }) (*Dataset, error) {
	var d Dataset
	var rawQuery []byte
	var rawFields sql.NullString
	if err := scanner.Scan(
		&d.ID,
		&d.DatasourceID,
		&d.Name,
		&d.Type,
		&d.DataShape,
		&d.RefreshIntervalMs,
		&d.Status,
		&rawQuery,
		&rawFields,
		&d.Description,
		&d.CreatedBy,
		&d.UpdatedBy,
		&d.CreatedAt,
		&d.UpdatedAt,
	); err != nil {
		return nil, err
	}
	if len(rawQuery) > 0 {
		d.QueryConfig = rawQuery
	} else {
		d.QueryConfig = []byte("{}")
	}
	d.FieldsSchema = make([]FieldSchema, 0)
	if rawFields.Valid && strings.TrimSpace(rawFields.String) != "" {
		_ = json.Unmarshal([]byte(rawFields.String), &d.FieldsSchema)
	}
	return &d, nil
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
	return d, nil
}

// GetByCollectionRef looks up a dataset by its harnsGateway collection channel.
// It uses the query_config.collectionId so synchronization stays idempotent
// without a separate code column.
func (s *MySQLStore) GetByCollectionRef(ctx context.Context, datasourceID, collectionID string) (*Dataset, error) {
	row := s.db.QueryRowContext(ctx,
		selectColumns+" WHERE `datasource_id` = ? AND JSON_UNQUOTE(JSON_EXTRACT(`query_config`, '$.collectionId')) = ? LIMIT 1",
		datasourceID, collectionID)
	d, err := scanDataset(row)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, response.ErrInternalI18n("dataset.get_failed")
	}
	return d, nil
}

// GetByThingModelRef looks up a dataset by its harnsIot ThingModel ID stored in query_config.thingModelId.
func (s *MySQLStore) GetByThingModelRef(ctx context.Context, datasourceID, thingModelID string) (*Dataset, error) {
	row := s.db.QueryRowContext(ctx,
		selectColumns+" WHERE `datasource_id` = ? AND JSON_UNQUOTE(JSON_EXTRACT(`query_config`, '$.thingModelId')) = ? LIMIT 1",
		datasourceID, thingModelID)
	d, err := scanDataset(row)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, response.ErrInternalI18n("dataset.get_failed")
	}
	return d, nil
}

func (s *MySQLStore) Create(ctx context.Context, d *Dataset) error {
	fieldsJSON, _ := json.Marshal(d.FieldsSchema)
	_, err := s.db.ExecContext(
		ctx,
		"INSERT INTO `dataset` (`id`, `datasource_id`, `name`, `type`, `data_shape`, `refresh_interval_ms`, `status`, `query_config`, `fields_schema`, `description`, `created_by`, `updated_by`) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
		d.ID, d.DatasourceID, d.Name, d.Type, d.DataShape, d.RefreshIntervalMs, d.Status, string(d.QueryConfig), string(fieldsJSON), d.Description, d.CreatedBy, d.UpdatedBy,
	)
	return err
}

func (s *MySQLStore) Update(ctx context.Context, d *Dataset) error {
	fieldsJSON, _ := json.Marshal(d.FieldsSchema)
	res, err := s.db.ExecContext(
		ctx,
		"UPDATE `dataset` SET `datasource_id` = ?, `name` = ?, `data_shape` = ?, `refresh_interval_ms` = ?, `status` = ?, `query_config` = ?, `fields_schema` = ?, `description` = ?, `updated_by` = ? WHERE `id` = ?",
		d.DatasourceID, d.Name, d.DataShape, d.RefreshIntervalMs, d.Status, string(d.QueryConfig), string(fieldsJSON), d.Description, d.UpdatedBy, d.ID,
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
		"UPDATE `dataset` SET `status` = ?, `updated_by` = ? WHERE `id` = ?",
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
	fieldsJSON, _ := json.Marshal(fields)
	_, err := s.db.ExecContext(
		ctx,
		"UPDATE `dataset` SET `data_shape` = ?, `fields_schema` = ?, `updated_by` = ? WHERE `id` = ?",
		dataShape, string(fieldsJSON), updatedBy, id,
	)
	if err != nil {
		return response.ErrInternalI18n("dataset.update_schema_failed")
	}
	return nil
}

func (s *MySQLStore) Delete(ctx context.Context, id string) error {
	res, err := s.db.ExecContext(ctx, "DELETE FROM `dataset` WHERE `id` = ?", id)
	if err != nil {
		return response.ErrInternalI18n("dataset.delete_failed")
	}
	if affected, _ := res.RowsAffected(); affected == 0 {
		return response.ErrNotFoundI18n("dataset.not_found")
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
	res, err := s.db.ExecContext(ctx, "DELETE FROM `dataset` WHERE `id` IN ("+placeholders+")", args...)
	if err != nil {
		return 0, response.ErrInternalI18n("dataset.delete_failed")
	}
	affected, _ := res.RowsAffected()
	return affected, nil
}

func mapMySQLError(err error, dupMsgID string) error {
	if err == nil {
		return nil
	}
	var mysqlErr *mysql.MySQLError
	if errors.As(err, &mysqlErr) && mysqlErr.Number == 1062 {
		return response.ErrConflictI18n(dupMsgID)
	}
	return response.ErrInternalI18n("common.db_error")
}
