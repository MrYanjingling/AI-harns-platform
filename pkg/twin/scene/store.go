package scene

import (
	"context"
	"database/sql"
	"errors"
	"strings"
	"time"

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
	UpdatePublishStatus(ctx context.Context, id string, status int) error
	RecordPublished(ctx context.Context, id string, nodes []ScenePublishNode, at time.Time) error
	UpdateVersion(ctx context.Context, id string, version string) error
	ListSceneNamesByDataset(ctx context.Context, datasetID string) ([]string, error)
}

// MySQLStore implements Store backed by MySQL.
type MySQLStore struct {
	db *sql.DB
}

func NewMySQLStore(db *sql.DB) *MySQLStore {
	return &MySQLStore{db: db}
}

func sceneColumns() string {
	return "`id`, `category`, `name`, IFNULL(`description`, ''), `mode`, `content`, `node_count`, `version`, `publish_status`, IFNULL(`thumbnail_url`, ''), `created_by`, `updated_by`, `created_at`, `updated_at`"
}

func sceneSummaryColumns() string {
	return "`id`, `category`, `name`, IFNULL(`description`, ''), " +
		"`mode`, IFNULL(`version`, '1.0.0'), `publish_status`, IFNULL(`thumbnail_url`, ''), " +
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
		&item.PublishStatus,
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
		&item.PublishStatus,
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
	if ps := strings.TrimSpace(q.PublishStatus); ps != "" {
		switch ps {
		case "0":
			where += " AND `publish_status` = 0"
		case "1":
			where += " AND `publish_status` = 1"
		default:
			return nil, 0, response.ErrBadRequest("发布状态参数无效")
		}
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
	for _, item := range items {
		nodes, nodeErr := s.listPublishNodes(ctx, item.ID)
		if nodeErr != nil {
			return nil, 0, nodeErr
		}
		item.PublishNodes = nodes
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
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return response.ErrInternal("创建场景失败")
	}
	defer func() { _ = tx.Rollback() }()
	_, err = tx.ExecContext(
		ctx,
		`INSERT INTO scene (
			id, category, name, description, mode, content, node_count, version, publish_status, thumbnail_url,
			created_by, updated_by, created_at, updated_at
		) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
		item.ID,
		item.Category,
		item.Name,
		nullString(item.Description),
		item.Mode,
		item.Content,
		item.NodeCount,
		item.Version,
		item.PublishStatus,
		nullString(item.ThumbnailURL),
		item.CreatedBy,
		item.UpdatedBy,
		item.CreatedAt,
		item.UpdatedAt,
	)
	if err != nil {
		return mapMySQLError(err, "场景已存在")
	}
	if err := syncSceneDatasets(ctx, tx, item.ID, item.DatasetIDs); err != nil {
		return err
	}
	if err := tx.Commit(); err != nil {
		return response.ErrInternal("创建场景失败")
	}
	return nil
}

func (s *MySQLStore) Update(ctx context.Context, item *Scene) error {
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return response.ErrInternal("更新场景失败")
	}
	defer func() { _ = tx.Rollback() }()
	res, err := tx.ExecContext(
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
	if err := syncSceneDatasets(ctx, tx, item.ID, item.DatasetIDs); err != nil {
		return err
	}
	if err := tx.Commit(); err != nil {
		return response.ErrInternal("更新场景失败")
	}
	return nil
}

func (s *MySQLStore) Delete(ctx context.Context, id string) error {
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return response.ErrInternal("删除场景失败")
	}
	defer func() { _ = tx.Rollback() }()
	if _, err := tx.ExecContext(ctx, "DELETE FROM `scene_dataset` WHERE `scene_id` = ?", id); err != nil {
		return response.ErrInternal("删除场景失败")
	}
	if _, err := tx.ExecContext(ctx, "DELETE FROM `scene_publish_node` WHERE `scene_id` = ?", id); err != nil {
		return response.ErrInternal("删除场景失败")
	}
	res, err := tx.ExecContext(ctx, "DELETE FROM `scene` WHERE `id` = ?", id)
	if err != nil {
		return response.ErrInternal("删除场景失败")
	}
	affected, _ := res.RowsAffected()
	if affected == 0 {
		return response.ErrNotFound("场景不存在")
	}
	if err := tx.Commit(); err != nil {
		return response.ErrInternal("删除场景失败")
	}
	return nil
}

func syncSceneDatasets(ctx context.Context, tx *sql.Tx, sceneID string, datasetIDs []string) error {
	if _, err := tx.ExecContext(ctx, "DELETE FROM `scene_dataset` WHERE `scene_id` = ?", sceneID); err != nil {
		return response.ErrInternal("更新场景数据集关联失败")
	}
	seen := make(map[string]struct{}, len(datasetIDs))
	for _, rawID := range datasetIDs {
		id := strings.TrimSpace(rawID)
		if id == "" {
			continue
		}
		if _, dup := seen[id]; dup {
			continue
		}
		seen[id] = struct{}{}
		if _, err := tx.ExecContext(
			ctx,
			"INSERT INTO `scene_dataset` (`scene_id`, `dataset_id`) VALUES (?, ?)",
			sceneID,
			id,
		); err != nil {
			return response.ErrInternal("更新场景数据集关联失败")
		}
	}
	return nil
}

func (s *MySQLStore) ListSceneNamesByDataset(ctx context.Context, datasetID string) ([]string, error) {
	rows, err := s.db.QueryContext(
		ctx,
		`SELECT s.name FROM scene s INNER JOIN scene_dataset sd ON sd.scene_id = s.id
		 WHERE sd.dataset_id = ? ORDER BY s.name ASC, s.id ASC`,
		datasetID,
	)
	if err != nil {
		return nil, response.ErrInternal("查询数据集关联场景失败")
	}
	defer func() { _ = rows.Close() }()
	names := make([]string, 0)
	for rows.Next() {
		var name string
		if err := rows.Scan(&name); err != nil {
			return nil, response.ErrInternal("读取数据集关联场景失败")
		}
		names = append(names, name)
	}
	return names, nil
}

func (s *MySQLStore) UpdatePublishStatus(ctx context.Context, id string, status int) error {
	var exists int
	if err := s.db.QueryRowContext(ctx, "SELECT 1 FROM `scene` WHERE `id` = ?", id).Scan(&exists); err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return response.ErrNotFound("场景不存在")
		}
		return response.ErrInternal("查询场景失败")
	}
	if _, err := s.db.ExecContext(ctx, "UPDATE `scene` SET `publish_status` = ? WHERE `id` = ?", status, id); err != nil {
		return response.ErrInternal("更新场景发布状态失败")
	}
	return nil
}

func (s *MySQLStore) listPublishNodes(ctx context.Context, sceneID string) ([]ScenePublishNode, error) {
	rows, err := s.db.QueryContext(ctx,
		"SELECT `node_id`, `node_name`, `published_at` FROM `scene_publish_node` WHERE `scene_id` = ? ORDER BY `published_at` DESC, `node_id` ASC",
		sceneID,
	)
	if err != nil {
		return nil, response.ErrInternal("查询场景发布节点失败")
	}
	defer func() { _ = rows.Close() }()
	nodes := make([]ScenePublishNode, 0)
	for rows.Next() {
		var (
			node    ScenePublishNode
			pubTime any
		)
		if scanErr := rows.Scan(&node.NodeID, &node.NodeName, &pubTime); scanErr != nil {
			return nil, response.ErrInternal("读取场景发布节点失败")
		}
		if t, ok := pubTime.(time.Time); ok {
			node.PublishedAt = t
		}
		nodes = append(nodes, node)
	}
	return nodes, nil
}

func (s *MySQLStore) RecordPublished(ctx context.Context, id string, nodes []ScenePublishNode, at time.Time) error {
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return response.ErrInternal("开始发布状态事务失败")
	}
	defer func() { _ = tx.Rollback() }()
	var exists int
	if err := tx.QueryRowContext(ctx, "SELECT 1 FROM `scene` WHERE `id` = ?", id).Scan(&exists); err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return response.ErrNotFound("场景不存在")
		}
		return response.ErrInternal("查询场景失败")
	}
	if _, err := tx.ExecContext(ctx, "UPDATE `scene` SET `publish_status` = 1 WHERE `id` = ?", id); err != nil {
		return response.ErrInternal("更新场景发布状态失败")
	}
	for _, node := range nodes {
		nodeID := strings.TrimSpace(node.NodeID)
		if nodeID == "" {
			continue
		}
		if _, err := tx.ExecContext(ctx,
			"DELETE FROM `scene_publish_node` WHERE `scene_id` = ? AND `node_id` = ?",
			id, nodeID,
		); err != nil {
			return response.ErrInternal("清理场景发布节点失败")
		}
		if _, err := tx.ExecContext(ctx,
			"INSERT INTO `scene_publish_node` (`scene_id`, `node_id`, `node_name`, `published_at`) VALUES (?, ?, ?, ?)",
			id, nodeID, strings.TrimSpace(node.NodeName), at,
		); err != nil {
			return response.ErrInternal("保存场景发布节点失败")
		}
	}
	if err := tx.Commit(); err != nil {
		return response.ErrInternal("提交场景发布状态失败")
	}
	return nil
}

func (s *MySQLStore) UpdateVersion(ctx context.Context, id string, version string) error {
	if _, err := s.db.ExecContext(ctx, "UPDATE `scene` SET `version` = ? WHERE `id` = ?", strings.TrimSpace(version), id); err != nil {
		return response.ErrInternal("更新场景版本失败")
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
