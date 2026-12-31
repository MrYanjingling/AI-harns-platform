package screenmgr

import (
	"context"
	"database/sql"
	"fmt"
	"strings"
	"time"
)

const schemaSQL = `
CREATE TABLE IF NOT EXISTS screen_settings (
    singleton    INTEGER PRIMARY KEY CHECK (singleton = 1),
    enabled      INTEGER NOT NULL DEFAULT 0,
    updated_time TEXT NOT NULL,
    CHECK (enabled IN (0, 1))
);
CREATE TABLE IF NOT EXISTS screen (
    id           TEXT PRIMARY KEY,
    name_zh      TEXT NOT NULL,
    name_en      TEXT NOT NULL DEFAULT '',
    url          TEXT NOT NULL,
    created_time TEXT NOT NULL,
    updated_time TEXT NOT NULL,
    CHECK (name_zh <> ''),
    CHECK (url <> '')
);
CREATE INDEX IF NOT EXISTS idx_screen_updated_time ON screen (updated_time DESC);
`

// Store persists screens and the screen feature switch in SQLite.
type Store struct {
	db *sql.DB
}

func NewStore(db *sql.DB) *Store {
	return &Store{db: db}
}

func (s *Store) Initialize(ctx context.Context) error {
	if s == nil || s.db == nil {
		return fmt.Errorf("screen store database is nil")
	}
	if _, err := s.db.ExecContext(ctx, schemaSQL); err != nil {
		return err
	}
	_, err := s.db.ExecContext(ctx,
		`INSERT OR IGNORE INTO screen_settings (singleton, enabled, updated_time) VALUES (1, 0, ?)`,
		formatTime(time.Now().UTC()))
	return err
}

func (s *Store) GetSettings(ctx context.Context) (*Settings, error) {
	var enabled int
	var updatedRaw string
	if err := s.db.QueryRowContext(ctx,
		`SELECT enabled, updated_time FROM screen_settings WHERE singleton = 1`).Scan(&enabled, &updatedRaw); err != nil {
		return nil, err
	}
	updated, err := parseTime(updatedRaw)
	if err != nil {
		return nil, err
	}
	return &Settings{Enabled: enabled == 1, UpdatedTime: updated}, nil
}

func (s *Store) UpdateSettings(ctx context.Context, item *Settings) error {
	if item == nil {
		return fmt.Errorf("screen settings is nil")
	}
	now := time.Now().UTC()
	item.UpdatedTime = now
	res, err := s.db.ExecContext(ctx,
		`UPDATE screen_settings SET enabled = ?, updated_time = ? WHERE singleton = 1`,
		boolInt(item.Enabled), formatTime(now))
	if err != nil {
		return err
	}
	n, err := res.RowsAffected()
	if err != nil {
		return err
	}
	if n == 0 {
		return sql.ErrNoRows
	}
	return nil
}

func (s *Store) List(ctx context.Context, q ListQuery) ([]*Screen, int64, error) {
	q.NormalizeOrAll()
	where := "1=1"
	args := make([]any, 0, 2)
	if keyword := strings.TrimSpace(q.Keyword); keyword != "" {
		where = "(name_zh LIKE ? OR name_en LIKE ? OR url LIKE ?)"
		like := "%" + keyword + "%"
		args = append(args, like, like, like)
	}
	var total int64
	if err := s.db.QueryRowContext(ctx, `SELECT COUNT(1) FROM screen WHERE `+where, args...).Scan(&total); err != nil {
		return nil, 0, err
	}
	query := `SELECT id, name_zh, name_en, url, created_time, updated_time FROM screen WHERE ` + where +
		` ORDER BY updated_time DESC, id DESC`
	queryArgs := append([]any{}, args...)
	if !q.IsAll() {
		query += " LIMIT ? OFFSET ?"
		queryArgs = append(queryArgs, q.Limit(), q.Offset())
	}
	rows, err := s.db.QueryContext(ctx, query, queryArgs...)
	if err != nil {
		return nil, 0, err
	}
	defer rows.Close()
	out := make([]*Screen, 0)
	for rows.Next() {
		item, err := scanScreen(rows)
		if err != nil {
			return nil, 0, err
		}
		out = append(out, item)
	}
	return out, total, rows.Err()
}

func (s *Store) Get(ctx context.Context, id string) (*Screen, error) {
	return scanScreen(s.db.QueryRowContext(ctx,
		`SELECT id, name_zh, name_en, url, created_time, updated_time FROM screen WHERE id = ?`, id))
}

func (s *Store) Create(ctx context.Context, item *Screen) error {
	if item == nil {
		return fmt.Errorf("screen is nil")
	}
	_, err := s.db.ExecContext(ctx,
		`INSERT INTO screen (id, name_zh, name_en, url, created_time, updated_time) VALUES (?, ?, ?, ?, ?, ?)`,
		item.ID, item.NameZh, item.NameEn, item.URL,
		formatTime(item.CreatedTime.UTC()), formatTime(item.UpdatedTime.UTC()))
	return err
}

func (s *Store) Update(ctx context.Context, item *Screen) error {
	if item == nil {
		return fmt.Errorf("screen is nil")
	}
	res, err := s.db.ExecContext(ctx,
		`UPDATE screen SET name_zh = ?, name_en = ?, url = ?, updated_time = ? WHERE id = ?`,
		item.NameZh, item.NameEn, item.URL, formatTime(item.UpdatedTime.UTC()), item.ID)
	if err != nil {
		return err
	}
	n, err := res.RowsAffected()
	if err != nil {
		return err
	}
	if n == 0 {
		return sql.ErrNoRows
	}
	return nil
}

func (s *Store) Delete(ctx context.Context, id string) error {
	res, err := s.db.ExecContext(ctx, `DELETE FROM screen WHERE id = ?`, id)
	if err != nil {
		return err
	}
	n, err := res.RowsAffected()
	if err != nil {
		return err
	}
	if n == 0 {
		return sql.ErrNoRows
	}
	return nil
}

type rowScanner interface {
	Scan(dest ...any) error
}

func scanScreen(row rowScanner) (*Screen, error) {
	var (
		item                   Screen
		createdRaw, updatedRaw string
	)
	if err := row.Scan(&item.ID, &item.NameZh, &item.NameEn, &item.URL, &createdRaw, &updatedRaw); err != nil {
		return nil, err
	}
	created, err := parseTime(createdRaw)
	if err != nil {
		return nil, err
	}
	updated, err := parseTime(updatedRaw)
	if err != nil {
		return nil, err
	}
	item.CreatedTime = created
	item.UpdatedTime = updated
	return &item, nil
}

func formatTime(value time.Time) string {
	return value.UTC().Format(time.RFC3339Nano)
}

func parseTime(value string) (time.Time, error) {
	return time.Parse(time.RFC3339Nano, value)
}

func boolInt(value bool) int {
	if value {
		return 1
	}
	return 0
}
