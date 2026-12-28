package scene

import (
	"context"
	"database/sql"
	"errors"
	"strings"

	"github.com/go-sql-driver/mysql"

	"harns-platform/pkg/twin/apis/response"
)

// Store defines persistence operations for the `scene` table.
type Store interface {
	List(ctx context.Context, q SceneListQuery) ([]*Scene, int64, error)
	GetByID(ctx context.Context, id string) (*Scene, error)
	Create(ctx context.Context, s *Scene) error
	Update(ctx context.Context, s *Scene) error
	Delete(ctx context.Context, id string) error
}

// MySQLStore implements Store backed by MySQL.
type MySQLStore struct {
	db *sql.DB
}

func NewMySQLStore(db *sql.DB) *MySQLStore {
	return &MySQLStore{db: db}
}

func sceneColumns() string {
	return "`id`, `category`, `name`, IFNULL(`description`, ''), `mode`, `content`, `node_count`, `version`, IFNULL(`thumbnail_url`, ''), `created_by`, `updated_by`, `created_at`, `updated_at`"
}

func sceneSummaryColumns() string {
	return "`id`, `category`, `name`, IFNULL(`description`, ''), " +
		"`mode`, IFNULL(`version`, '1.0.0'), IFNULL(`thumbnail_url`, ''), " +
		"`created_by`, `updated_by`, `created_at`, `updated_at`"
}

func scanSceneSummary(scanner interface{ Scan(...any) error }) (*Scene, error) {
	var item Scene
	if err := scanner.Scan(
		&item.ID,
		&item.Category,
		&item.Name,
		&item.Description,
		&item.Mode,
		&item.Version,
		&item.ThumbnailURL,
		&item.CreatedBy,
		&item.UpdatedBy,
		&item.CreatedAt,
		&item.UpdatedAt,
	); err != nil {
		return nil, err
	}
	return &item, nil
}

func scanScene(scanner interface{ Scan(...any) error }) (*Scene, error) {
	var item Scene
	if err := scanner.Scan(
		&item.ID,
		&item.Category,
		&item.Name,
		&item.Description,
		&item.Mode,
		&item.Content,
		&item.NodeCount,
		&item.Version,
		&item.ThumbnailURL,
		&item.CreatedBy,
		&item.UpdatedBy,
		&item.CreatedAt,
		&item.UpdatedAt,
	); err != nil {
		return nil, err
	}
	return &item, nil
}

func (s *MySQLStore) List(ctx context.Context, q SceneListQuery) ([]*Scene, int64, error) {
	where := "WHERE 1=1"
	args := make([]any, 0, 4)
	if category := strings.TrimSpace(q.Category); category != "" {
		where += " AND `category` = ?"
		args = append(args, category)
	}
	if keyword := strings.TrimSpace(q.Keyword); keyword != "" {
		where += " AND (`name` LIKE ? OR IFNULL(`description`, '') LIKE ?)"
		like := "%" + keyword + "%"
		args = append(args, like, like)
	}

	var total int64
	if err := s.db.QueryRowContext(ctx, "SELECT COUNT(*) FROM `scene` "+where, args...).Scan(&total); err != nil {
		return nil, 0, response.ErrInternal("查询场景总数失败")
	}

	query := "SELECT " + sceneSummaryColumns() + " FROM `scene` " + where + " ORDER BY `updated_at` DESC, `id` DESC"
	if !q.IsAll() {
		query += " LIMIT ? OFFSET ?"
		args = append(args, q.Limit(), q.Offset())
	}
	rows, err := s.db.QueryContext(ctx, query, args...)
	if err != nil {
		return nil, 0, response.ErrInternal("查询场景列表失败")
	}
	defer func() { _ = rows.Close() }()

	items := make([]*Scene, 0)
	for rows.Next() {
		item, scanErr := scanSceneSummary(rows)
		if scanErr != nil {
			return nil, 0, response.ErrInternal("读取场景记录失败")
		}
		items = append(items, item)
	}
	return items, total, nil
}

func (s *MySQLStore) GetByID(ctx context.Context, id string) (*Scene, error) {
	row := s.db.QueryRowContext(ctx, "SELECT "+sceneColumns()+" FROM `scene` WHERE `id` = ?", id)
	item, err := scanScene(row)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, response.ErrNotFound("场景不存在")
	}
	if err != nil {
		return nil, response.ErrInternal("查询场景详情失败")
	}
	return item, nil
}

func (s *MySQLStore) Create(ctx context.Context, item *Scene) error {
	_, err := s.db.ExecContext(
		ctx,
		`INSERT INTO scene (
			id, category, name, description, mode, content, node_count, version, thumbnail_url,
			created_by, updated_by, created_at, updated_at
		) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
		item.ID,
		item.Category,
		item.Name,
		nullString(item.Description),
		item.Mode,
		item.Content,
		item.NodeCount,
		item.Version,
		nullString(item.ThumbnailURL),
		item.CreatedBy,
		item.UpdatedBy,
		item.CreatedAt,
		item.UpdatedAt,
	)
	return mapMySQLError(err, "场景已存在")
}

func (s *MySQLStore) Update(ctx context.Context, item *Scene) error {
	res, err := s.db.ExecContext(
		ctx,
		`UPDATE scene SET
			category = ?, name = ?, description = ?, mode = ?, content = ?, node_count = ?, version = ?, thumbnail_url = ?,
			updated_by = ?, updated_at = ?
		WHERE id = ?`,
		item.Category,
		item.Name,
		nullString(item.Description),
		item.Mode,
		item.Content,
		item.NodeCount,
		item.Version,
		nullString(item.ThumbnailURL),
		item.UpdatedBy,
		item.UpdatedAt,
		item.ID,
	)
	if err != nil {
		return response.ErrInternal("更新场景失败")
	}
	affected, _ := res.RowsAffected()
	if affected == 0 {
		return response.ErrNotFound("场景不存在")
	}
	return nil
}

func (s *MySQLStore) Delete(ctx context.Context, id string) error {
	res, err := s.db.ExecContext(ctx, "DELETE FROM `scene` WHERE `id` = ?", id)
	if err != nil {
		return response.ErrInternal("删除场景失败")
	}
	affected, _ := res.RowsAffected()
	if affected == 0 {
		return response.ErrNotFound("场景不存在")
	}
	return nil
}

func nullString(v string) any {
	if strings.TrimSpace(v) == "" {
		return nil
	}
	return v
}

func mapMySQLError(err error, duplicateMessage string) error {
	if err == nil {
		return nil
	}
	var mysqlErr *mysql.MySQLError
	if errors.As(err, &mysqlErr) && mysqlErr.Number == 1062 {
		return response.ErrConflict(duplicateMessage)
	}
	return response.ErrInternal("写入场景失败")
}
