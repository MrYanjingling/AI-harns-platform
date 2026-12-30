package config

import (
	"context"
	"database/sql"
	"fmt"
	"log"

	"github.com/minio/minio-go/v7"
	"github.com/redis/go-redis/v9"

	"harns-platform/cmd/harns-twin-studio/options"
	"harns-platform/pkg/twin/migrate"
	"harns-platform/pkg/twin/storage"
)

// Config holds live infrastructure connections initialized from Options.
type Config struct {
	Options     *options.Options
	DB          *sql.DB
	Redis       redis.UniversalClient
	MinIO       *minio.Client
	MinIOBucket string
}

// Build opens MySQL, runs optional migrations, and connects Redis & MinIO.
func Build(ctx context.Context, o *options.Options) (*Config, error) {
	c := &Config{
		Options:     o,
		MinIOBucket: o.MinIO.Bucket,
	}

	if o.MySQL.Host != "" {
		db, err := storage.OpenMySQL(ctx, o.MySQL)
		if err != nil {
			return nil, fmt.Errorf("init mysql: %w", err)
		}
		c.DB = db
		if o.Migrate {
			if err := migrate.Up(db, o.MySQL.Database); err != nil {
				c.Close()
				return nil, fmt.Errorf("migrate mysql: %w", err)
			}
			log.Printf("[harns-twin-studio] mysql migrations applied (db=%s)", o.MySQL.Database)
		}
	}

	if len(o.Redis.Addrs) > 0 {
		rdb, err := storage.OpenRedis(ctx, o.Redis)
		if err != nil {
			c.Close()
			return nil, fmt.Errorf("init redis: %w", err)
		}
		c.Redis = rdb
	}

	if o.MinIO.Endpoint != "" {
		mc, err := storage.OpenMinIO(ctx, o.MinIO)
		if err != nil {
			c.Close()
			return nil, fmt.Errorf("init minio: %w", err)
		}
		c.MinIO = mc
	}

	return c, nil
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
