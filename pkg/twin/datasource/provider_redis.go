package datasource

import (
	"context"
	"encoding/json"
	"fmt"
	"strings"
	"time"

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
	mode := strings.ToLower(strings.TrimSpace(cfg.Mode))
	if mode == "" {
		mode = RedisModeSingle
	}
	cfg.Mode = mode
	cfg.TLS = NormalizeTLSClientConfig(cfg.TLS)
	if cfg.MaxActive <= 0 {
		cfg.MaxActive = DefaultRedisMaxActive
	}
	if cfg.TimeoutMs <= 0 {
		cfg.TimeoutMs = DefaultRedisTimeoutMs
	}
	issues := make([]validation.FieldIssue, 0)
	issues = append(issues, ValidateTLSClientConfig(cfg.TLS)...)
	if mode != RedisModeSingle && mode != RedisModeCluster && mode != RedisModeSentinel {
		issues = append(issues, validation.FieldIssue{Field: "config.mode", MsgID: "validate.redis_mode_invalid"})
	}
	cfg.MasterName = strings.TrimSpace(cfg.MasterName)
	if mode == RedisModeSentinel && cfg.MasterName == "" {
		issues = append(issues, validation.FieldIssue{Field: "config.masterName", MsgID: "validate.redis_master_required"})
	}
	if len(cfg.Addresses) == 0 {
		issues = append(issues, validation.FieldIssue{Field: "config.addresses", MsgID: "validate.redis_address_required"})
	} else if addresses, addrErr := NormalizeAddressList(cfg.Addresses, 6379); addrErr != nil {
		issues = append(issues, validation.FieldIssue{Field: "config.addresses", MsgID: "validate.redis_address_invalid"})
	} else {
		if mode == RedisModeSingle && len(addresses) != 1 {
			issues = append(issues, validation.FieldIssue{Field: "config.addresses", MsgID: "validate.redis_single_address_only"})
		}
		cfg.Addresses = addresses
	}
	if err := validation.New(issues); err != nil {
		return "", nil, err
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
	client, err := BuildRedisUniversalClient(cfg)
	if err != nil {
		return failResult(start, start, err.Error())
	}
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
