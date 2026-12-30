package licensemgr

import (
	"context"
	"database/sql"
	"fmt"
)

type Store struct{ db *sql.DB }

func NewStore(db *sql.DB) *Store { return &Store{db: db} }

func (s *Store) Get(ctx context.Context) (string, error) {
	if s == nil || s.db == nil {
		return "", fmt.Errorf("license store database is nil")
	}
	var data string
	err := s.db.QueryRowContext(ctx, `SELECT data FROM license WHERE id = ?`, LicenseRecordID).Scan(&data)
	return data, err
}

func (s *Store) Save(ctx context.Context, data string) error {
	if s == nil || s.db == nil {
		return fmt.Errorf("license store database is nil")
	}
	_, err := s.db.ExecContext(ctx,
		`INSERT INTO license (id, data) VALUES (?, ?)
		 ON CONFLICT(id) DO UPDATE SET data = excluded.data`,
		LicenseRecordID, data)
	if err != nil {
		// MySQL does not support ON CONFLICT syntax.
		_, err2 := s.db.ExecContext(ctx,
			`INSERT INTO license (id, data) VALUES (?, ?)
			 ON DUPLICATE KEY UPDATE data = VALUES(data)`,
			LicenseRecordID, data)
		return err2
	}
	return nil
}
