package storage

import (
	"context"
	"database/sql"
	"fmt"
	"time"

	_ "github.com/go-sql-driver/mysql"
	"github.com/minio/minio-go/v7"
	"github.com/minio/minio-go/v7/pkg/credentials"
	"github.com/redis/go-redis/v9"
)

// MySQLConfig holds MySQL connection pool parameters.
type MySQLConfig struct {
	Host                   string `json:"host" yaml:"host"`
	Port                   int    `json:"port" yaml:"port"`
	Username               string `json:"username" yaml:"username"`
	Password               string `json:"password" yaml:"password"`
	Database               string `json:"database" yaml:"database"`
	Charset                string `json:"charset" yaml:"charset"`
	MaxOpenConns           int    `json:"max-open-conns" yaml:"max-open-conns"`
	MaxIdleConns           int    `json:"max-idle-conns" yaml:"max-idle-conns"`
	ConnMaxLifetimeMinutes int    `json:"conn-max-lifetime-minutes" yaml:"conn-max-lifetime-minutes"`
}

// RedisConfig holds Redis client settings.
type RedisConfig struct {
	Addrs               []string `json:"addrs" yaml:"addrs"`
	Username            string   `json:"username" yaml:"username"`
	Password            string   `json:"password" yaml:"password"`
	DB                  int      `json:"db" yaml:"db"`
	ReadTimeoutSeconds  int      `json:"read-timeout-seconds" yaml:"read-timeout-seconds"`
	WriteTimeoutSeconds int      `json:"write-timeout-seconds" yaml:"write-timeout-seconds"`
}

// MinIOConfig holds MinIO object storage settings.
type MinIOConfig struct {
	Endpoint  string `json:"endpoint" yaml:"endpoint"`
	AccessKey string `json:"access-key" yaml:"access-key"`
	SecretKey string `json:"secret-key" yaml:"secret-key"`
	UseSSL    bool   `json:"use-ssl" yaml:"use-ssl"`
	Bucket    string `json:"bucket" yaml:"bucket"`
}

// OpenMySQL initializes and verifies a MySQL *sql.DB connection pool.
func OpenMySQL(ctx context.Context, cfg MySQLConfig) (*sql.DB, error) {
	if cfg.Host == "" || cfg.Database == "" {
		return nil, fmt.Errorf("mysql host and database are required")
	}
	port := cfg.Port
	if port <= 0 {
		port = 3306
	}
	charset := cfg.Charset
	if charset == "" {
		charset = "utf8mb4"
	}
	dsn := fmt.Sprintf("%s:%s@tcp(%s:%d)/%s?charset=%s&parseTime=true&loc=Local&multiStatements=true",
		cfg.Username, cfg.Password, cfg.Host, port, cfg.Database, charset)
	db, err := sql.Open("mysql", dsn)
	if err != nil {
		return nil, fmt.Errorf("open mysql: %w", err)
	}
	if cfg.MaxOpenConns > 0 {
		db.SetMaxOpenConns(cfg.MaxOpenConns)
	}
	if cfg.MaxIdleConns > 0 {
		db.SetMaxIdleConns(cfg.MaxIdleConns)
	}
	if cfg.ConnMaxLifetimeMinutes > 0 {
		db.SetConnMaxLifetime(time.Duration(cfg.ConnMaxLifetimeMinutes) * time.Minute)
	}
	pingCtx, cancel := context.WithTimeout(ctx, 5*time.Second)
	defer cancel()
	if err := db.PingContext(pingCtx); err != nil {
		_ = db.Close()
		return nil, fmt.Errorf("ping mysql: %w", err)
	}
	return db, nil
}

// OpenRedis initializes and verifies a Redis UniversalClient.
func OpenRedis(ctx context.Context, cfg RedisConfig) (redis.UniversalClient, error) {
	if len(cfg.Addrs) == 0 {
		return nil, fmt.Errorf("redis addrs are required")
	}
	readTimeout := time.Duration(cfg.ReadTimeoutSeconds) * time.Second
	if readTimeout <= 0 {
		readTimeout = 3 * time.Second
	}
	writeTimeout := time.Duration(cfg.WriteTimeoutSeconds) * time.Second
	if writeTimeout <= 0 {
		writeTimeout = 3 * time.Second
	}
	client := redis.NewUniversalClient(&redis.UniversalOptions{
		Addrs:        cfg.Addrs,
		Username:     cfg.Username,
		Password:     cfg.Password,
		DB:           cfg.DB,
		ReadTimeout:  readTimeout,
		WriteTimeout: writeTimeout,
	})
	pingCtx, cancel := context.WithTimeout(ctx, 5*time.Second)
	defer cancel()
	if err := client.Ping(pingCtx).Err(); err != nil {
		_ = client.Close()
		return nil, fmt.Errorf("ping redis: %w", err)
	}
	return client, nil
}

// OpenMinIO initializes a MinIO client and ensures the default bucket exists.
func OpenMinIO(ctx context.Context, cfg MinIOConfig) (*minio.Client, error) {
	if cfg.Endpoint == "" {
		return nil, fmt.Errorf("minio endpoint is required")
	}
	client, err := minio.New(cfg.Endpoint, &minio.Options{
		Creds:  credentials.NewStaticV4(cfg.AccessKey, cfg.SecretKey, ""),
		Secure: cfg.UseSSL,
	})
	if err != nil {
		return nil, fmt.Errorf("init minio: %w", err)
	}
	if cfg.Bucket != "" {
		checkCtx, cancel := context.WithTimeout(ctx, 5*time.Second)
		defer cancel()
		exists, err := client.BucketExists(checkCtx, cfg.Bucket)
		if err != nil {
			return nil, fmt.Errorf("check minio bucket %q: %w", cfg.Bucket, err)
		}
		if !exists {
			if err := client.MakeBucket(checkCtx, cfg.Bucket, minio.MakeBucketOptions{}); err != nil {
				return nil, fmt.Errorf("create minio bucket %q: %w", cfg.Bucket, err)
			}
		}
	}
	return client, nil
}
