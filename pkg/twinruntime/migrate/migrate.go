package migrate

import (
	"context"
	"database/sql"
	"fmt"
	"strings"
)

const (
	DialectSQLite = "sqlite"
	DialectMySQL  = "mysql"

	// Default admin seed matching pkg/twin/migrations/000002_seed_admin.up.sql (admin / harns@iot).
	defaultAdminID   = "01M6KGSCACPFET7BPJGBQ15WMF"
	defaultAdminHash = "$2y$10$yKFB6HeMaIzpkk6Lbl9HZOlFlJxais077EVLxYiso21Yvf30diNy6"
)

// Up initializes all tables, indexes, and the default super administrator account
// on either SQLite or MySQL.
func Up(ctx context.Context, db *sql.DB, driver string) error {
	dialect := NormalizeDialect(driver)
	stmts := sqliteStatements()
	if dialect == DialectMySQL {
		stmts = mysqlStatements()
	}
	for i, stmt := range stmts {
		trimmed := strings.TrimSpace(stmt)
		if trimmed == "" {
			continue
		}
		if _, err := db.ExecContext(ctx, trimmed); err != nil {
			// Ignore duplicate index errors on older MySQL versions that lack CREATE INDEX IF NOT EXISTS.
			lower := strings.ToLower(err.Error())
			if dialect == DialectMySQL && (strings.Contains(lower, "duplicate key name") || strings.Contains(lower, "already exists")) {
				continue
			}
			return fmt.Errorf("apply %s migration #%d: %w", dialect, i+1, err)
		}
	}
	return nil
}

// NormalizeDialect normalizes driver strings to "sqlite" or "mysql".
func NormalizeDialect(driver string) string {
	if strings.EqualFold(strings.TrimSpace(driver), DialectMySQL) {
		return DialectMySQL
	}
	return DialectSQLite
}
