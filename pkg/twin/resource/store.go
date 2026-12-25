package resource

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"strings"

	"github.com/go-sql-driver/mysql"

	"harns-platform/pkg/twin/apis/response"
)

// Store defines persistence operations for `category` and `resource_asset`.
type Store interface {
	// Category operations
	ListCategories(ctx context.Context, q CategoryListQuery) ([]*Category, int64, error)
	GetCategoryByID(ctx context.Context, id string) (*Category, error)
	CreateCategory(ctx context.Context, cat *Category) error
	UpdateCategory(ctx context.Context, cat *Category) error
	DeleteCategory(ctx context.Context, id string) error
	CountAssetsByCategory(ctx context.Context, categoryID string) (int64, error)

	// Resource asset operations
	ListAssets(ctx context.Context, q AssetListQuery) ([]*Asset, int64, error)
	GetAssetByID(ctx context.Context, id string) (*Asset, error)
	CreateAsset(ctx context.Context, a *Asset) error
	UpdateAsset(ctx context.Context, a *Asset) error
	DeleteAsset(ctx context.Context, id string) error
}

// MySQLStore implements Store backed by MySQL.
type MySQLStore struct {
	db *sql.DB
}

func NewMySQLStore(db *sql.DB) *MySQLStore {
	return &MySQLStore{db: db}
}

func (s *MySQLStore) ListCategories(ctx context.Context, q CategoryListQuery) ([]*Category, int64, error) {
	where := "WHERE 1=1"
	var args []any
	if kw := strings.TrimSpace(q.Keyword); kw != "" {
		where += " AND (`name` LIKE ? OR `description` LIKE ?)"
		like := "%" + kw + "%"
		args = append(args, like, like)
	}

	var total int64
	if err := s.db.QueryRowContext(ctx, "SELECT COUNT(*) FROM `category` "+where, args...).Scan(&total); err != nil {
		return nil, 0, response.ErrInternal("查询分类总数失败")
	}

	query := "SELECT `id`, `name`, IFNULL(`description`, '') FROM `category` " + where + " ORDER BY `id` DESC"
	if !q.IsAll() {
		query += " LIMIT ? OFFSET ?"
		args = append(args, q.Limit(), q.Offset())
	}
	rows, err := s.db.QueryContext(ctx, query, args...)
	if err != nil {
		return nil, 0, response.ErrInternal("查询分类列表失败")
	}
	defer func() { _ = rows.Close() }()

	items := make([]*Category, 0)
	for rows.Next() {
		var c Category
		if err := rows.Scan(&c.ID, &c.Name, &c.Description); err != nil {
			return nil, 0, response.ErrInternal("读取分类记录失败")
		}
		items = append(items, &c)
	}
	return items, total, nil
}

func (s *MySQLStore) GetCategoryByID(ctx context.Context, id string) (*Category, error) {
	var c Category
	err := s.db.QueryRowContext(
		ctx,
		"SELECT `id`, `name`, IFNULL(`description`, '') FROM `category` WHERE `id` = ?",
		id,
	).Scan(&c.ID, &c.Name, &c.Description)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, response.ErrNotFound("分类不存在")
	}
	if err != nil {
		return nil, response.ErrInternal("查询分类失败")
	}
	return &c, nil
}

func (s *MySQLStore) CreateCategory(ctx context.Context, cat *Category) error {
	_, err := s.db.ExecContext(
		ctx,
		"INSERT INTO `category` (`id`, `name`, `description`) VALUES (?, ?, ?)",
		cat.ID, cat.Name, cat.Description,
	)
	return mapMySQLError(err, "分类名称已存在")
}

func (s *MySQLStore) UpdateCategory(ctx context.Context, cat *Category) error {
	res, err := s.db.ExecContext(
		ctx,
		"UPDATE `category` SET `name` = ?, `description` = ? WHERE `id` = ?",
		cat.Name, cat.Description, cat.ID,
	)
	if err != nil {
		return mapMySQLError(err, "分类名称已存在")
	}
	affected, _ := res.RowsAffected()
	if affected == 0 {
		return response.ErrNotFound("分类不存在")
	}
	return nil
}

func (s *MySQLStore) DeleteCategory(ctx context.Context, id string) error {
	res, err := s.db.ExecContext(ctx, "DELETE FROM `category` WHERE `id` = ?", id)
	if err != nil {
		return response.ErrInternal("删除分类失败")
	}
	affected, _ := res.RowsAffected()
	if affected == 0 {
		return response.ErrNotFound("分类不存在")
	}
	return nil
}

func (s *MySQLStore) CountAssetsByCategory(ctx context.Context, categoryID string) (int64, error) {
	var count int64
	err := s.db.QueryRowContext(
		ctx,
		"SELECT COUNT(*) FROM `resource_asset` WHERE `category_id` = ?",
		categoryID,
	).Scan(&count)
	if err != nil {
		return 0, response.ErrInternal("校验分类引用失败")
	}
	return count, nil
}

const assetSelectColumns = `
	r.id, r.kind, r.name,
	IFNULL(r.category_id, ''), IFNULL(c.name, ''),
	IFNULL(r.description, ''), r.tags, r.fonts, r.canvas_mode,
	IFNULL(r.doc_file_id, ''), IFNULL(r.thumbnail_file_id, ''), IFNULL(r.image_file_path, ''),
	r.state_count, r.data_binding_count, r.anim_binding_count,
	r.created_by, r.updated_by, r.created_at, r.updated_at
`

func scanAsset(scanner interface{ Scan(dest ...any) error }) (*Asset, error) {
	var a Asset
	var tagsRaw, fontsRaw sql.NullString
	err := scanner.Scan(
		&a.ID, &a.Kind, &a.Name,
		&a.CategoryID, &a.CategoryName,
		&a.Description, &tagsRaw, &fontsRaw, &a.CanvasMode,
		&a.DocFileID, &a.ThumbnailFileID, &a.ImageFilePath,
		&a.StateCount, &a.DataBindingCount, &a.AnimBindingCount,
		&a.CreatedBy, &a.UpdatedBy, &a.CreatedAt, &a.UpdatedAt,
	)
	if err != nil {
		return nil, err
	}
	a.Tags = decodeStringSlice(tagsRaw)
	a.Fonts = decodeStringSlice(fontsRaw)
	populateAssetURLs(&a)
	return &a, nil
}

func (s *MySQLStore) ListAssets(ctx context.Context, q AssetListQuery) ([]*Asset, int64, error) {
	where := "WHERE 1=1"
	var args []any

	if kind := strings.TrimSpace(q.Kind); kind != "" {
		where += " AND r.`kind` = ?"
		args = append(args, kind)
	}
	if catID := strings.TrimSpace(q.CategoryID); catID != "" {
		where += " AND r.`category_id` = ?"
		args = append(args, catID)
	}
	if mode := strings.TrimSpace(q.CanvasMode); mode != "" {
		where += " AND r.`canvas_mode` = ?"
		args = append(args, mode)
	}
	if kw := strings.TrimSpace(q.Keyword); kw != "" {
		where += " AND (r.`name` LIKE ? OR r.`description` LIKE ?)"
		like := "%" + kw + "%"
		args = append(args, like, like)
	}

	var total int64
	if err := s.db.QueryRowContext(
		ctx,
		"SELECT COUNT(*) FROM `resource_asset` r "+where,
		args...,
	).Scan(&total); err != nil {
		return nil, 0, response.ErrInternal("查询资源总数失败")
	}

	query := "SELECT " + assetSelectColumns +
		" FROM `resource_asset` r LEFT JOIN `category` c ON r.`category_id` = c.`id` " +
		where + " ORDER BY r.`updated_at` DESC, r.`id` DESC"
	if !q.IsAll() {
		query += " LIMIT ? OFFSET ?"
		args = append(args, q.Limit(), q.Offset())
	}

	rows, err := s.db.QueryContext(ctx, query, args...)
	if err != nil {
		return nil, 0, response.ErrInternal("查询资源列表失败")
	}
	defer func() { _ = rows.Close() }()

	items := make([]*Asset, 0)
	for rows.Next() {
		a, err := scanAsset(rows)
		if err != nil {
			return nil, 0, response.ErrInternal("读取资源记录失败")
		}
		items = append(items, a)
	}
	return items, total, nil
}

func (s *MySQLStore) GetAssetByID(ctx context.Context, id string) (*Asset, error) {
	query := "SELECT " + assetSelectColumns +
		" FROM `resource_asset` r LEFT JOIN `category` c ON r.`category_id` = c.`id`" +
		" WHERE r.`id` = ?"
	a, err := scanAsset(s.db.QueryRowContext(ctx, query, id))
	if errors.Is(err, sql.ErrNoRows) {
		return nil, response.ErrNotFound("资源不存在")
	}
	if err != nil {
		return nil, response.ErrInternal("查询资源详情失败")
	}
	return a, nil
}

func (s *MySQLStore) CreateAsset(ctx context.Context, a *Asset) error {
	tagsJSON := encodeStringSlice(a.Tags)
	fontsJSON := encodeStringSlice(a.Fonts)
	_, err := s.db.ExecContext(
		ctx,
		`INSERT INTO resource_asset (
			id, kind, name, category_id, description, tags, fonts, canvas_mode,
			doc_file_id, thumbnail_file_id, image_file_path, state_count, data_binding_count, anim_binding_count,
			created_by, updated_by, created_at, updated_at
		) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
		a.ID, a.Kind, a.Name, nullableString(a.CategoryID), a.Description, tagsJSON, fontsJSON, a.CanvasMode,
		nullableString(a.DocFileID), nullableString(a.ThumbnailFileID), nullableString(a.ImageFilePath), a.StateCount, a.DataBindingCount, a.AnimBindingCount,
		a.CreatedBy, a.UpdatedBy, a.CreatedAt, a.UpdatedAt,
	)
	return mapMySQLError(err, "资源已存在")
}

func (s *MySQLStore) UpdateAsset(ctx context.Context, a *Asset) error {
	tagsJSON := encodeStringSlice(a.Tags)
	fontsJSON := encodeStringSlice(a.Fonts)
	res, err := s.db.ExecContext(
		ctx,
		`UPDATE resource_asset SET
			name = ?, category_id = ?, description = ?, tags = ?, fonts = ?, canvas_mode = ?,
			doc_file_id = ?, thumbnail_file_id = ?, image_file_path = ?,
			state_count = ?, data_binding_count = ?, anim_binding_count = ?,
			updated_by = ?, updated_at = ?
		WHERE id = ?`,
		a.Name, nullableString(a.CategoryID), a.Description, tagsJSON, fontsJSON, a.CanvasMode,
		nullableString(a.DocFileID), nullableString(a.ThumbnailFileID), nullableString(a.ImageFilePath),
		a.StateCount, a.DataBindingCount, a.AnimBindingCount,
		a.UpdatedBy, a.UpdatedAt, a.ID,
	)
	if err != nil {
		return response.ErrInternal("更新资源失败")
	}
	affected, _ := res.RowsAffected()
	if affected == 0 {
		return response.ErrNotFound("资源不存在")
	}
	return nil
}

func (s *MySQLStore) DeleteAsset(ctx context.Context, id string) error {
	res, err := s.db.ExecContext(ctx, "DELETE FROM `resource_asset` WHERE `id` = ?", id)
	if err != nil {
		return response.ErrInternal("删除资源失败")
	}
	affected, _ := res.RowsAffected()
	if affected == 0 {
		return response.ErrNotFound("资源不存在")
	}
	return nil
}

func nullableString(v string) sql.NullString {
	v = strings.TrimSpace(v)
	if v == "" {
		return sql.NullString{}
	}
	return sql.NullString{String: v, Valid: true}
}

func encodeStringSlice(items []string) string {
	if len(items) == 0 {
		return "[]"
	}
	b, err := json.Marshal(items)
	if err != nil {
		return "[]"
	}
	return string(b)
}

func decodeStringSlice(raw sql.NullString) []string {
	if !raw.Valid || strings.TrimSpace(raw.String) == "" {
		return []string{}
	}
	var out []string
	if err := json.Unmarshal([]byte(raw.String), &out); err != nil || out == nil {
		return []string{}
	}
	return out
}

func mapMySQLError(err error, dupMsg string) error {
	if err == nil {
		return nil
	}
	var mysqlErr *mysql.MySQLError
	if errors.As(err, &mysqlErr) && mysqlErr.Number == 1062 {
		return response.ErrConflict(dupMsg)
	}
	return response.ErrInternal(err.Error())
}
