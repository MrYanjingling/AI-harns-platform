package resourcefile

import (
	"context"
	"database/sql"
	"errors"
	"strings"

	"harns-platform/pkg/twin/apis/response"
)

// Store defines persistence operations for `resource_file`.
type Store interface {
	List(ctx context.Context, q FileListQuery) ([]*FileAsset, int64, error)
	GetByID(ctx context.Context, id string) (*FileAsset, error)
	Create(ctx context.Context, file *FileAsset) error
	Update(ctx context.Context, file *FileAsset) error
	Delete(ctx context.Context, id string) error
}

// MySQLStore implements Store backed by MySQL.
type MySQLStore struct {
	db *sql.DB
}

func NewMySQLStore(db *sql.DB) *MySQLStore {
	return &MySQLStore{db: db}
}

const fileSelectColumns = `
	id, name, IFNULL(description, ''), file_name, file_path,
	file_size, file_type, postfix, mime_type,
	created_by, updated_by, created_at, updated_at
`

func scanFile(scanner interface{ Scan(dest ...any) error }) (*FileAsset, error) {
	var f FileAsset
	if err := scanner.Scan(
		&f.ID, &f.Name, &f.Description, &f.FileName, &f.FilePath,
		&f.FileSize, &f.FileType, &f.Postfix, &f.MimeType,
		&f.CreatedBy, &f.UpdatedBy, &f.CreatedAt, &f.UpdatedAt,
	); err != nil {
		return nil, err
	}
	return &f, nil
}

func (s *MySQLStore) List(ctx context.Context, q FileListQuery) ([]*FileAsset, int64, error) {
	where := "WHERE 1=1"
	var args []any

	if kw := strings.TrimSpace(q.Keyword); kw != "" {
		where += " AND (`name` LIKE ? OR `file_name` LIKE ?)"
		like := "%" + kw + "%"
		args = append(args, like, like)
	}
	if fileType := NormalizeFileType(q.FileType); fileType != "" {
		where += " AND `file_type` = ?"
		args = append(args, fileType)
	}

	var total int64
	if err := s.db.QueryRowContext(ctx, "SELECT COUNT(*) FROM `resource_file` "+where, args...).Scan(&total); err != nil {
		return nil, 0, response.ErrInternal("查询文件总数失败")
	}

	query := "SELECT " + fileSelectColumns + " FROM `resource_file` " + where + " ORDER BY `updated_at` DESC, `id` DESC"
	if !q.IsAll() {
		query += " LIMIT ? OFFSET ?"
		args = append(args, q.Limit(), q.Offset())
	}
	rows, err := s.db.QueryContext(ctx, query, args...)
	if err != nil {
		return nil, 0, response.ErrInternal("查询文件列表失败")
	}
	defer func() { _ = rows.Close() }()

	items := make([]*FileAsset, 0)
	for rows.Next() {
		file, err := scanFile(rows)
		if err != nil {
			return nil, 0, response.ErrInternal("读取文件记录失败")
		}
		items = append(items, file)
	}
	return items, total, nil
}

func (s *MySQLStore) GetByID(ctx context.Context, id string) (*FileAsset, error) {
	query := "SELECT " + fileSelectColumns + " FROM `resource_file` WHERE `id` = ?"
	file, err := scanFile(s.db.QueryRowContext(ctx, query, id))
	if errors.Is(err, sql.ErrNoRows) {
		return nil, response.ErrNotFound("文件不存在")
	}
	if err != nil {
		return nil, response.ErrInternal("查询文件失败")
	}
	return file, nil
}

func (s *MySQLStore) Create(ctx context.Context, file *FileAsset) error {
	_, err := s.db.ExecContext(
		ctx,
		`INSERT INTO resource_file (
			id, name, description, file_name, file_path,
			file_size, file_type, postfix, mime_type,
			created_by, updated_by, created_at, updated_at
		) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
		file.ID, file.Name, file.Description, file.FileName, file.FilePath,
		file.FileSize, file.FileType, file.Postfix, file.MimeType,
		file.CreatedBy, file.UpdatedBy, file.CreatedAt, file.UpdatedAt,
	)
	if err != nil {
		return response.ErrInternal("创建文件记录失败: " + err.Error())
	}
	return nil
}

func (s *MySQLStore) Update(ctx context.Context, file *FileAsset) error {
	res, err := s.db.ExecContext(
		ctx,
		`UPDATE resource_file SET
			name = ?, description = ?, file_type = ?, updated_by = ?, updated_at = ?
		WHERE id = ?`,
		file.Name, file.Description, file.FileType, file.UpdatedBy, file.UpdatedAt, file.ID,
	)
	if err != nil {
		return response.ErrInternal("更新文件记录失败")
	}
	affected, _ := res.RowsAffected()
	if affected == 0 {
		return response.ErrNotFound("文件不存在")
	}
	return nil
}

func (s *MySQLStore) Delete(ctx context.Context, id string) error {
	res, err := s.db.ExecContext(ctx, "DELETE FROM `resource_file` WHERE `id` = ?", id)
	if err != nil {
		return response.ErrInternal("删除文件记录失败")
	}
	affected, _ := res.RowsAffected()
	if affected == 0 {
		return response.ErrNotFound("文件不存在")
	}
	return nil
}
