package datasource

import (
	"context"
	"encoding/json"
	"fmt"
	"strings"
	"time"

	"github.com/redis/go-redis/v9"

	"harns-platform/pkg/twin/validation"
)

func init() {
	RegisterProvider(&RedisProvider{})
}

// RedisProvider handles validation, normalization, connectivity checks, and pool eviction for Redis datasources.
type RedisProvider struct {
	BaseProvider
}

func (p *RedisProvider) Type() string { return TypeRedis }

func (p *RedisProvider) ValidateAndNormalize(_ string, rawConfig json.RawMessage) (string, json.RawMessage, error) {
	var cfg RedisConfig
	if err := json.Unmarshal(rawConfig, &cfg); err != nil {
		return "", nil, validation.New([]validation.FieldIssue{
			{Field: "config", MsgID: "validate.datasource_config_invalid"},
		})
	}
	cfg.Host = strings.TrimSpace(cfg.Host)
	if cfg.Port <= 0 {
		cfg.Port = 6379
	}
	if cfg.MaxActive <= 0 {
		cfg.MaxActive = DefaultRedisMaxActive
	}
	if cfg.TimeoutMs <= 0 {
		cfg.TimeoutMs = DefaultRedisTimeoutMs
	}
	if cfg.Host == "" {
		return "", nil, validation.New([]validation.FieldIssue{
			{Field: "config.host", MsgID: "validate.redis_host_required"},
		})
	}
	normalized, _ := json.Marshal(cfg)
	return "", normalized, nil
}

func (p *RedisProvider) TestConnection(ctx context.Context, _ string, rawConfig json.RawMessage) TestResult {
	start := time.Now()
	var cfg RedisConfig
	if err := json.Unmarshal(rawConfig, &cfg); err != nil {
		return failResult(start, start, fmt.Sprintf("Redis 配置解析失败: %v", err))
	}
	opts, err := BuildRedisOptions(cfg)
	if err != nil {
		return failResult(start, start, err.Error())
	}
	client := redis.NewClient(opts)
	defer func() { _ = client.Close() }()

	if err := client.Ping(ctx).Err(); err != nil {
		return failResult(start, start, fmt.Sprintf("Redis PING 失败: %v", err))
	}
	return okResult(start, "Redis 连接成功")
}

func (p *RedisProvider) OnUpdated(_ context.Context, _, newDS *Datasource) error {
	if newDS != nil {
		EvictDatasourcePool(newDS.ID)
	}
	return nil
}

func (p *RedisProvider) OnStatusChanged(_ context.Context, ds *Datasource, status int) error {
	if ds != nil && status == StatusDisabled {
		EvictDatasourcePool(ds.ID)
	}
	return nil
}

func (p *RedisProvider) OnDeleted(_ context.Context, ds *Datasource) error {
	if ds != nil {
		EvictDatasourcePool(ds.ID)
	}
	return nil
}
