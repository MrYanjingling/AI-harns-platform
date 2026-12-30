package config

import (
	"context"
	"database/sql"
	"fmt"
	"log"
	"os"
	"path/filepath"

	"github.com/redis/go-redis/v9"
	_ "modernc.org/sqlite"

	"harns-platform/cmd/harns-twin-runtime/options"
	"harns-platform/pkg/twin/storage"
	"harns-platform/pkg/twinruntime/migrate"
)

// Config holds live infrastructure connections initialized from Options.
type Config struct {
	Options *options.Options
	Driver  string
	DB      *sql.DB
	Redis   redis.UniversalClient
}

// Build opens either SQLite (default) or MySQL, runs automatic schema migrations,
// and optionally connects Redis when configured.
func Build(ctx context.Context, o *options.Options) (*Config, error) {
	driver := migrate.NormalizeDialect(o.Storage.Driver)
	c := &Config{
		Options: o,
		Driver:  driver,
	}

	if driver == migrate.DialectMySQL {
		if o.MySQL.Host == "" {
			return nil, fmt.Errorf("storage.driver is mysql, but mysql.host is empty")
		}
		db, err := storage.OpenMySQL(ctx, o.MySQL)
		if err != nil {
			return nil, fmt.Errorf("init mysql: %w", err)
		}
		c.DB = db
	} else {
		dbPath := o.Storage.SQLitePath
		if err := os.MkdirAll(filepath.Dir(dbPath), 0o755); err != nil {
			return nil, fmt.Errorf("create sqlite parent dir: %w", err)
		}
		db, err := openSQLite(ctx, dbPath)
		if err != nil {
			return nil, fmt.Errorf("init sqlite (%s): %w", dbPath, err)
		}
		c.DB = db
	}

	if o.Migrate {
		if err := migrate.Up(ctx, c.DB, driver); err != nil {
			c.Close()
			return nil, fmt.Errorf("migrate %s: %w", driver, err)
		}
		log.Printf("[harns-twin-runtime] %s schema initialized", driver)
	}

	if len(o.Redis.Addrs) > 0 {
		rdb, err := storage.OpenRedis(ctx, o.Redis)
		if err != nil {
			c.Close()
			return nil, fmt.Errorf("init redis: %w", err)
		}
		c.Redis = rdb
	}

	return c, nil
}

func openSQLite(ctx context.Context, dbPath string) (*sql.DB, error) {
	dsn := fmt.Sprintf("file:%s?_pragma=busy_timeout(5000)&_pragma=journal_mode(WAL)&_pragma=synchronous(NORMAL)&_pragma=foreign_keys(1)", filepath.ToSlash(dbPath))
	db, err := sql.Open("sqlite", dsn)
	if err != nil {
		return nil, err
	}
	db.SetMaxOpenConns(4)
	db.SetMaxIdleConns(2)
	pragmas := []string{
		"PRAGMA journal_mode = WAL",
		"PRAGMA synchronous = NORMAL",
		"PRAGMA busy_timeout = 5000",
		"PRAGMA foreign_keys = ON",
	}
	for _, p := range pragmas {
		if _, err := db.ExecContext(ctx, p); err != nil {
			_ = db.Close()
			return nil, err
		}
	}
	return db, nil
}

// Close releases all opened infrastructure connections.
func (c *Config) Close() {
	if c.Redis != nil {
		_ = c.Redis.Close()
	}
	if c.DB != nil {
		_ = c.DB.Close()
	}
}
