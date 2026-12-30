package store

import (
	"context"
	"crypto/rand"
	"database/sql"
	"math/big"

	"harns-platform/pkg/twinruntime/migrate"
)

const base62Alphabet = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz"

// QueryExec unifies *sql.DB and *sql.Tx so store helpers can participate in transactions.
type QueryExec interface {
	ExecContext(ctx context.Context, query string, args ...any) (sql.Result, error)
	QueryContext(ctx context.Context, query string, args ...any) (*sql.Rows, error)
	QueryRowContext(ctx context.Context, query string, args ...any) *sql.Row
}

// Store provides dual-driver (SQLite / MySQL) persistence for harns-twin-runtime.
type Store struct {
	db      *sql.DB
	dialect string
}

func New(db *sql.DB, driver string) *Store {
	return &Store{
		db:      db,
		dialect: migrate.NormalizeDialect(driver),
	}
}

func (s *Store) DB() *sql.DB {
	return s.db
}

func (s *Store) Dialect() string {
	return s.dialect
}

// WithTx executes fn inside a single SQL transaction, rolling back on error.
func (s *Store) WithTx(ctx context.Context, fn func(tx *sql.Tx) error) error {
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	if err := fn(tx); err != nil {
		_ = tx.Rollback()
		return err
	}
	return tx.Commit()
}

// RandomBase62 generates a cryptographically random Base62 string of length n.
func RandomBase62(n int) (string, error) {
	out := make([]byte, n)
	max := big.NewInt(int64(len(base62Alphabet)))
	for i := 0; i < n; i++ {
		num, err := rand.Int(rand.Reader, max)
		if err != nil {
			return "", err
		}
		out[i] = base62Alphabet[num.Int64()]
	}
	return string(out), nil
}

// NewPublishCode generates a high-entropy URL-safe publish code (`p_<18 base62>`).
func NewPublishCode() (string, error) {
	suffix, err := RandomBase62(18)
	if err != nil {
		return "", err
	}
	return "p_" + suffix, nil
}

// NewAccessToken generates a high-entropy runtime link access token (`trk_<32 base62>`).
func NewAccessToken() (string, error) {
	suffix, err := RandomBase62(32)
	if err != nil {
		return "", err
	}
	return "trk_" + suffix, nil
}
