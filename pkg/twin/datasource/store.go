package datasource

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"strings"
	"time"

	"harns-platform/pkg/twin/apis/response"
	"harns-platform/pkg/twin/sqlcompat"
)

// Store defines persistence operations for the `datasource` table.
type Store interface {
	List(ctx context.Context, q ListQuery) ([]*Datasource, int64, error)
	GetByID(ctx context.Context, id string) (*Datasource, error)
	Create(ctx context.Context, ds *Datasource) error
	Update(ctx context.Context, ds *Datasource) error
	UpdateConfig(ctx context.Context, id string, config json.RawMessage) error
	UpdateStatus(ctx context.Context, id string, status int, updatedBy string) error
	UpdateConnectStatus(ctx context.Context, id string, connectStatus int, connectErr string, connectTime time.Time) error
	Delete(ctx context.Context, id string) error
	CountDatasetsByDatasource(ctx context.Context, datasourceID string) (int64, error)
	ListPollingTargets(ctx context.Context) ([]*Datasource, error)
}

// MySQLStore implements Store backed by MySQL.
type MySQLStore struct {
	db *sql.DB
}

func NewMySQLStore(db *sql.DB) *MySQLStore {
	return &MySQLStore{db: db}
}

// NewSQLStore returns a SQL-backed datasource store compatible with both MySQL and SQLite.
func NewSQLStore(db *sql.DB) *MySQLStore {
	return &MySQLStore{db: db}
}

const selectColumns = "SELECT `id`, `name`, `type`, IFNULL(`db_type`, ''), `status`, `config`, `last_connect_status`, IFNULL(`last_connect_error`, ''), `last_connect_time`, IFNULL(`description`, ''), `created_by`, `updated_by`, `created_at`, `updated_at` FROM `datasource`"

func scanDatasource(scanner interface{ Scan(dest ...any) error }) (*Datasource, error) {
	var ds Datasource
	var rawCfg []byte
	var rawLastTime, rawCreated, rawUpdated any
	if err := scanner.Scan(
		&ds.ID,
		&ds.Name,
		&ds.Type,
		&ds.DBType,
		&ds.Status,
		&rawCfg,
		&ds.LastConnectStatus,
		&ds.LastConnectError,
		&rawLastTime,
		&ds.Description,
		&ds.CreatedBy,
		&ds.UpdatedBy,
		&rawCreated,
		&rawUpdated,
	); err != nil {
		return nil, err
	}
	if len(rawCfg) > 0 {
		ds.Config = rawCfg
	} else {
		ds.Config = []byte("{}")
	}
	if t, parseErr := sqlcompat.ParseNullTime(rawLastTime); parseErr == nil {
		ds.LastConnectTime = t
	}
	if t, parseErr := sqlcompat.ParseTime(rawCreated); parseErr == nil {
		ds.CreatedAt = t
	}
	if t, parseErr := sqlcompat.ParseTime(rawUpdated); parseErr == nil {
		ds.UpdatedAt = t
	}
	return &ds, nil
}

func (s *MySQLStore) List(ctx context.Context, q ListQuery) ([]*Datasource, int64, error) {
	where := "WHERE 1=1"
	var args []any
	if kw := strings.TrimSpace(q.Keyword); kw != "" {
		where += " AND (`name` LIKE ? OR `description` LIKE ?)"
		like := "%" + kw + "%"
		args = append(args, like, like)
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
	if err := s.db.QueryRowContext(ctx, "SELECT COUNT(*) FROM `datasource` "+where, args...).Scan(&total); err != nil {
		return nil, 0, response.ErrInternalI18n("datasource.count_failed")
	}

	query := selectColumns + " " + where + " ORDER BY `updated_at` DESC, `id` DESC"
	if !q.IsAll() {
		query += " LIMIT ? OFFSET ?"
		args = append(args, q.Limit(), q.Offset())
	}
	rows, err := s.db.QueryContext(ctx, query, args...)
	if err != nil {
		return nil, 0, response.ErrInternalI18n("datasource.list_failed")
	}
	defer func() { _ = rows.Close() }()

	items := make([]*Datasource, 0)
	for rows.Next() {
		ds, err := scanDatasource(rows)
		if err != nil {
			return nil, 0, response.ErrInternalI18n("datasource.list_failed")
		}
		items = append(items, ds)
	}
	return items, total, nil
}

func (s *MySQLStore) GetByID(ctx context.Context, id string) (*Datasource, error) {
	row := s.db.QueryRowContext(ctx, selectColumns+" WHERE `id` = ?", id)
	ds, err := scanDatasource(row)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, response.ErrNotFoundI18n("datasource.not_found")
	}
	if err != nil {
		return nil, response.ErrInternalI18n("datasource.get_failed")
	}
	return ds, nil
}

func (s *MySQLStore) Create(ctx context.Context, ds *Datasource) error {
	var dbType any
	if strings.TrimSpace(ds.DBType) != "" {
		dbType = ds.DBType
	}
	var lastErr any
	if strings.TrimSpace(ds.LastConnectError) != "" {
		lastErr = ds.LastConnectError
	}
	_, err := s.db.ExecContext(
		ctx,
		"INSERT INTO `datasource` (`id`, `name`, `type`, `db_type`, `status`, `config`, `last_connect_status`, `last_connect_error`, `last_connect_time`, `description`, `created_by`, `updated_by`) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
		ds.ID, ds.Name, ds.Type, dbType, ds.Status, string(ds.Config), ds.LastConnectStatus, lastErr, ds.LastConnectTime, ds.Description, ds.CreatedBy, ds.UpdatedBy,
	)
	return err
}

func (s *MySQLStore) Update(ctx context.Context, ds *Datasource) error {
	var dbType any
	if strings.TrimSpace(ds.DBType) != "" {
		dbType = ds.DBType
	}
	var lastErr any
	if strings.TrimSpace(ds.LastConnectError) != "" {
		lastErr = ds.LastConnectError
	}
	res, err := s.db.ExecContext(
		ctx,
		"UPDATE `datasource` SET `name` = ?, `db_type` = ?, `status` = ?, `config` = ?, `last_connect_status` = ?, `last_connect_error` = ?, `last_connect_time` = ?, `description` = ?, `updated_by` = ?, `updated_at` = CURRENT_TIMESTAMP WHERE `id` = ?",
		ds.Name, dbType, ds.Status, string(ds.Config), ds.LastConnectStatus, lastErr, ds.LastConnectTime, ds.Description, ds.UpdatedBy, ds.ID,
	)
	if err != nil {
		return err
	}
	// MySQL reports 0 affected rows when the values are unchanged, so verify the
	// row still exists instead of treating a no-op update as not found.
	if affected, _ := res.RowsAffected(); affected == 0 {
		exists, existsErr := s.exists(ctx, ds.ID)
		if existsErr != nil {
			return response.ErrInternalI18n("datasource.get_failed")
		}
		if !exists {
			return response.ErrNotFoundI18n("datasource.not_found")
		}
	}
	return nil
}

func (s *MySQLStore) exists(ctx context.Context, id string) (bool, error) {
	var one int
	err := s.db.QueryRowContext(ctx, "SELECT 1 FROM `datasource` WHERE `id` = ?", id).Scan(&one)
	if errors.Is(err, sql.ErrNoRows) {
		return false, nil
	}
	if err != nil {
		return false, err
	}
	return true, nil
}

func (s *MySQLStore) UpdateConfig(ctx context.Context, id string, config json.RawMessage) error {
	res, err := s.db.ExecContext(
		ctx,
		"UPDATE `datasource` SET `config` = ?, `updated_at` = CURRENT_TIMESTAMP WHERE `id` = ?",
		string(config), id,
	)
	if err != nil {
		return response.ErrInternalI18n("common.db_error")
	}
	if affected, _ := res.RowsAffected(); affected == 0 {
		exists, existsErr := s.exists(ctx, id)
		if existsErr != nil {
			return response.ErrInternalI18n("datasource.get_failed")
		}
		if !exists {
			return response.ErrNotFoundI18n("datasource.not_found")
		}
	}
	return nil
}

func (s *MySQLStore) UpdateStatus(ctx context.Context, id string, status int, updatedBy string) error {
	res, err := s.db.ExecContext(
		ctx,
		"UPDATE `datasource` SET `status` = ?, `updated_by` = ?, `updated_at` = CURRENT_TIMESTAMP WHERE `id` = ?",
		status, updatedBy, id,
	)
	if err != nil {
		return response.ErrInternalI18n("datasource.update_status_failed")
	}
	if affected, _ := res.RowsAffected(); affected == 0 {
		return response.ErrNotFoundI18n("datasource.not_found")
	}
	return nil
}

func (s *MySQLStore) UpdateConnectStatus(ctx context.Context, id string, connectStatus int, connectErr string, connectTime time.Time) error {
	var errVal any
	if strings.TrimSpace(connectErr) != "" {
		errVal = connectErr
	}
	_, err := s.db.ExecContext(
		ctx,
		"UPDATE `datasource` SET `last_connect_status` = ?, `last_connect_error` = ?, `last_connect_time` = ? WHERE `id` = ?",
		connectStatus, errVal, connectTime, id,
	)
	if err != nil {
		return response.ErrInternalI18n("datasource.update_connect_failed")
	}
	return nil
}

func (s *MySQLStore) Delete(ctx context.Context, id string) error {
	res, err := s.db.ExecContext(ctx, "DELETE FROM `datasource` WHERE `id` = ?", id)
	if err != nil {
		return response.ErrInternalI18n("datasource.delete_failed")
	}
	if affected, _ := res.RowsAffected(); affected == 0 {
		return response.ErrNotFoundI18n("datasource.not_found")
	}
	return nil
}

func (s *MySQLStore) CountDatasetsByDatasource(ctx context.Context, datasourceID string) (int64, error) {
	var cnt int64
	if err := s.db.QueryRowContext(ctx, "SELECT COUNT(*) FROM `dataset` WHERE `datasource_id` = ?", datasourceID).Scan(&cnt); err != nil {
		return 0, response.ErrInternalI18n("datasource.check_datasets_failed")
	}
	return cnt, nil
}

func (s *MySQLStore) ListPollingTargets(ctx context.Context) ([]*Datasource, error) {
	rows, err := s.db.QueryContext(
		ctx,
		selectColumns+" WHERE `status` = 1 AND `type` IN (?, ?, ?, ?)",
		TypeHTTP, TypeDatabase, TypeHarnsGateway, TypeHarnsIoT,
	)
	if err != nil {
		return nil, err
	}
	defer func() { _ = rows.Close() }()

	items := make([]*Datasource, 0)
	for rows.Next() {
		ds, err := scanDatasource(rows)
		if err != nil {
			return nil, err
		}
		items = append(items, ds)
	}
	return items, nil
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
