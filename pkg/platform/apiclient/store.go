package apiclient

import (
	"context"
	"database/sql"
	"strings"
	"time"

	"harns-platform/pkg/apis"
)

type Store struct {
	db *sql.DB
}

func NewStore(db *sql.DB) *Store {
	return &Store{db: db}
}

const clientColumns = `id, version, name, client_id, client_secret, expires_at, status, remark, created_user, updated_user, created_time, updated_time`

func scanClient(row interface{ Scan(...any) error }) (*Client, error) {
	var (
		item      Client
		expiresAt sql.NullTime
	)
	err := row.Scan(&item.ID, &item.Version, &item.Name, &item.ClientID, &item.ClientSecret, &expiresAt,
		&item.Status, &item.Remark, &item.CreatedUser, &item.UpdatedUser, &item.CreatedTime, &item.UpdatedTime)
	if err != nil {
		return nil, err
	}
	if expiresAt.Valid {
		t := expiresAt.Time
		item.ExpiresAt = &t
	}
	return &item, nil
}

func (s *Store) Create(ctx context.Context, item *Client) error {
	_, err := s.db.ExecContext(ctx,
		`INSERT INTO api_clients (`+clientColumns+`) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
		item.ID, item.Version, item.Name, item.ClientID, item.ClientSecret, item.ExpiresAt,
		item.Status, item.Remark, item.CreatedUser, item.UpdatedUser, item.CreatedTime, item.UpdatedTime)
	return err
}

func (s *Store) Update(ctx context.Context, item *Client) error {
	res, err := s.db.ExecContext(ctx,
		`UPDATE api_clients SET version=?, name=?, client_secret=?, expires_at=?, status=?, remark=?, updated_user=?, updated_time=? WHERE id=?`,
		item.Version, item.Name, item.ClientSecret, item.ExpiresAt, item.Status, item.Remark,
		item.UpdatedUser, item.UpdatedTime, item.ID)
	if err != nil {
		return err
	}
	affected, err := res.RowsAffected()
	if err != nil {
		return err
	}
	if affected == 0 {
		return sql.ErrNoRows
	}
	return nil
}

func (s *Store) Delete(ctx context.Context, id string) error {
	res, err := s.db.ExecContext(ctx, `DELETE FROM api_clients WHERE id=?`, id)
	if err != nil {
		return err
	}
	affected, err := res.RowsAffected()
	if err != nil {
		return err
	}
	if affected == 0 {
		return sql.ErrNoRows
	}
	return nil
}

func (s *Store) GetByID(ctx context.Context, id string) (*Client, error) {
	return scanClient(s.db.QueryRowContext(ctx, `SELECT `+clientColumns+` FROM api_clients WHERE id=?`, id))
}

func (s *Store) GetByClientID(ctx context.Context, clientID string) (*Client, error) {
	return scanClient(s.db.QueryRowContext(ctx, `SELECT `+clientColumns+` FROM api_clients WHERE client_id=?`, clientID))
}

func (s *Store) ExistsClientID(ctx context.Context, clientID, excludeID string) (bool, error) {
	var count int
	err := s.db.QueryRowContext(ctx,
		`SELECT COUNT(1) FROM api_clients WHERE client_id=? AND id<>?`, clientID, excludeID).Scan(&count)
	if err != nil {
		return false, err
	}
	return count > 0, nil
}

func (s *Store) List(ctx context.Context, q apis.PageQuery, keyword string) ([]*Client, int64, error) {
	where := "1=1"
	args := make([]any, 0, 3)
	if keyword = strings.TrimSpace(keyword); keyword != "" {
		where = "(name LIKE ? OR client_id LIKE ?)"
		pattern := "%" + keyword + "%"
		args = append(args, pattern, pattern)
	}
	var total int64
	if err := s.db.QueryRowContext(ctx, `SELECT COUNT(1) FROM api_clients WHERE `+where, args...).Scan(&total); err != nil {
		return nil, 0, err
	}
	args = append(args, q.Limit(), q.Offset())
	rows, err := s.db.QueryContext(ctx,
		`SELECT `+clientColumns+` FROM api_clients WHERE `+where+` ORDER BY created_time DESC, id DESC LIMIT ? OFFSET ?`, args...)
	if err != nil {
		return nil, 0, err
	}
	defer rows.Close()
	out := make([]*Client, 0)
	for rows.Next() {
		item, err := scanClient(rows)
		if err != nil {
			return nil, 0, err
		}
		out = append(out, item)
	}
	return out, total, rows.Err()
}

var _ = time.Time{}
