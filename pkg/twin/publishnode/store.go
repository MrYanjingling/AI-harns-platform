package publishnode

import (
	"context"
	"database/sql"
	"errors"
	"strings"
	"time"

	"harns-platform/pkg/twin/apis/response"
	"harns-platform/pkg/twin/sqlcompat"
)

type SQLStore struct {
	db *sql.DB
}

func NewSQLStore(db *sql.DB) *SQLStore {
	return &SQLStore{db: db}
}

const nodeColumns = "`id`, `name`, `endpoint`, `runtime_id`, `secret`, `status`, `remark`, `last_connect_status`, `last_connect_time`, `created_user`, `updated_user`, `created_time`, `updated_time`"

func scanNode(scanner interface{ Scan(dest ...any) error }) (*Node, error) {
	var (
		n           Node
		connectTime any
		createdTime any
		updatedTime any
	)
	err := scanner.Scan(
		&n.ID, &n.Name, &n.Endpoint, &n.RuntimeID, &n.Secret, &n.Status, &n.Remark,
		&n.LastConnectStatus, &connectTime, &n.CreatedUser, &n.UpdatedUser, &createdTime, &updatedTime,
	)
	if err != nil {
		return nil, err
	}
	if t, parseErr := sqlcompat.ParseNullTime(connectTime); parseErr == nil {
		n.LastConnectTime = t
	}
	if t, parseErr := sqlcompat.ParseTime(createdTime); parseErr == nil {
		n.CreatedTime = t
	}
	if t, parseErr := sqlcompat.ParseTime(updatedTime); parseErr == nil {
		n.UpdatedTime = t
	}
	return &n, nil
}

func (s *SQLStore) List(ctx context.Context, q ListQuery) ([]*Node, int64, error) {
	q.NormalizeOrAll()
	where := make([]string, 0, 2)
	args := make([]any, 0, 4)
	if kw := strings.TrimSpace(q.Keyword); kw != "" {
		like := "%" + kw + "%"
		where = append(where, "(name LIKE ? OR endpoint LIKE ? OR runtime_id LIKE ?)")
		args = append(args, like, like, like)
	}
	if st := strings.TrimSpace(q.Status); st != "" {
		where = append(where, "status = ?")
		args = append(args, st)
	}
	cond := ""
	if len(where) > 0 {
		cond = " WHERE " + strings.Join(where, " AND ")
	}
	var total int64
	if err := s.db.QueryRowContext(ctx, "SELECT COUNT(*) FROM publish_node"+cond, args...).Scan(&total); err != nil {
		return nil, 0, response.ErrInternal("查询发布节点总数失败")
	}
	if total == 0 {
		return []*Node{}, 0, nil
	}
	query := "SELECT " + nodeColumns + " FROM publish_node" + cond + " ORDER BY created_time DESC, id DESC"
	listArgs := append([]any{}, args...)
	if !q.IsAll() {
		query += " LIMIT ? OFFSET ?"
		listArgs = append(listArgs, q.Limit(), q.Offset())
	}
	rows, err := s.db.QueryContext(ctx, query, listArgs...)
	if err != nil {
		return nil, 0, response.ErrInternal("查询发布节点列表失败")
	}
	defer rows.Close()
	items := make([]*Node, 0)
	for rows.Next() {
		item, err := scanNode(rows)
		if err != nil {
			return nil, 0, response.ErrInternal("读取发布节点失败")
		}
		items = append(items, item)
	}
	if err := rows.Err(); err != nil {
		return nil, 0, response.ErrInternal("读取发布节点失败")
	}
	return items, total, nil
}

func (s *SQLStore) GetByID(ctx context.Context, id string) (*Node, error) {
	row := s.db.QueryRowContext(ctx, "SELECT "+nodeColumns+" FROM publish_node WHERE id = ?", id)
	item, err := scanNode(row)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, response.ErrNotFoundI18n("publish_node.not_found")
	}
	if err != nil {
		return nil, response.ErrInternal("查询发布节点失败")
	}
	return item, nil
}

func (s *SQLStore) Create(ctx context.Context, item *Node) error {
	var connectTime any
	if item.LastConnectTime != nil {
		connectTime = *item.LastConnectTime
	}
	_, err := s.db.ExecContext(ctx,
		"INSERT INTO publish_node ("+nodeColumns+") VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
		item.ID, item.Name, item.Endpoint, item.RuntimeID, item.Secret, item.Status, item.Remark,
		item.LastConnectStatus, connectTime, item.CreatedUser, item.UpdatedUser, item.CreatedTime, item.UpdatedTime)
	if sqlcompat.IsUniqueViolation(err) {
		return response.ErrConflictI18n("publish_node.conflict")
	}
	if err != nil {
		return response.ErrInternal("创建发布节点失败")
	}
	return nil
}

func (s *SQLStore) Update(ctx context.Context, item *Node) error {
	res, err := s.db.ExecContext(ctx,
		`UPDATE publish_node SET name = ?, endpoint = ?, runtime_id = ?, secret = ?, status = ?, remark = ?,
		 updated_user = ?, updated_time = ? WHERE id = ?`,
		item.Name, item.Endpoint, item.RuntimeID, item.Secret, item.Status, item.Remark,
		item.UpdatedUser, item.UpdatedTime, item.ID)
	if sqlcompat.IsUniqueViolation(err) {
		return response.ErrConflictI18n("publish_node.conflict")
	}
	if err != nil {
		return response.ErrInternal("更新发布节点失败")
	}
	if n, _ := res.RowsAffected(); n == 0 {
		return response.ErrNotFoundI18n("publish_node.not_found")
	}
	return nil
}

func (s *SQLStore) UpdateStatus(ctx context.Context, id, status, operator string, at time.Time) error {
	res, err := s.db.ExecContext(ctx,
		"UPDATE publish_node SET status = ?, updated_user = ?, updated_time = ? WHERE id = ?",
		status, operator, at, id)
	if err != nil {
		return response.ErrInternal("更新发布节点状态失败")
	}
	if n, _ := res.RowsAffected(); n == 0 {
		return response.ErrNotFoundI18n("publish_node.not_found")
	}
	return nil
}

func (s *SQLStore) UpdateConnectStatus(ctx context.Context, id string, status int, at time.Time) error {
	res, err := s.db.ExecContext(ctx,
		"UPDATE publish_node SET last_connect_status = ?, last_connect_time = ? WHERE id = ?",
		status, at, id)
	if err != nil {
		return response.ErrInternal("更新发布节点连接状态失败")
	}
	if n, _ := res.RowsAffected(); n == 0 {
		return response.ErrNotFoundI18n("publish_node.not_found")
	}
	return nil
}

func (s *SQLStore) Delete(ctx context.Context, id string) error {
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return response.ErrInternal("删除发布节点失败")
	}
	defer func() { _ = tx.Rollback() }()

	rows, err := tx.QueryContext(ctx,
		"SELECT DISTINCT scene_id FROM scene_publish_node WHERE node_id = ?", id)
	if err != nil {
		return response.ErrInternal("查询发布节点场景关联失败")
	}
	sceneIDs := make([]string, 0)
	for rows.Next() {
		var sceneID string
		if scanErr := rows.Scan(&sceneID); scanErr != nil {
			_ = rows.Close()
			return response.ErrInternal("读取发布节点场景关联失败")
		}
		sceneIDs = append(sceneIDs, sceneID)
	}
	if err := rows.Err(); err != nil {
		_ = rows.Close()
		return response.ErrInternal("读取发布节点场景关联失败")
	}
	_ = rows.Close()

	if _, err := tx.ExecContext(ctx, "DELETE FROM scene_publish_node WHERE node_id = ?", id); err != nil {
		return response.ErrInternal("清理场景发布节点关联失败")
	}
	res, err := tx.ExecContext(ctx, "DELETE FROM publish_node WHERE id = ?", id)
	if err != nil {
		return response.ErrInternal("删除发布节点失败")
	}
	if n, _ := res.RowsAffected(); n == 0 {
		return response.ErrNotFoundI18n("publish_node.not_found")
	}
	for _, sceneID := range sceneIDs {
		var remaining int
		if err := tx.QueryRowContext(ctx,
			"SELECT COUNT(1) FROM scene_publish_node WHERE scene_id = ?", sceneID).Scan(&remaining); err != nil {
			return response.ErrInternal("更新场景发布状态失败")
		}
		if remaining == 0 {
			if _, err := tx.ExecContext(ctx,
				"UPDATE scene SET publish_status = 0 WHERE id = ?", sceneID); err != nil {
				return response.ErrInternal("更新场景发布状态失败")
			}
		}
	}
	if err := tx.Commit(); err != nil {
		return response.ErrInternal("删除发布节点失败")
	}
	return nil
}
