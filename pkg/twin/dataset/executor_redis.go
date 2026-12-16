package dataset

import (
	"context"
	"encoding/json"
	"fmt"
	"sort"
	"strings"

	"github.com/redis/go-redis/v9"

	"harns-platform/pkg/twin/datasource"
	"harns-platform/pkg/twin/validation"
)

func init() {
	RegisterExecutor(&RedisExecutor{})
}

// RedisExecutor handles query validation and single/batch Redis lookups for Redis datasets.
type RedisExecutor struct {
	BaseExecutor
}

func (e *RedisExecutor) Type() string { return datasource.TypeRedis }

func (e *RedisExecutor) ValidateQuery(rawQuery json.RawMessage) (json.RawMessage, error) {
	var cfg RedisQueryConfig
	if err := json.Unmarshal(rawQuery, &cfg); err != nil {
		return nil, mapQueryUnmarshalError(err)
	}

	cfg.DataType = normalizeRedisDataType(cfg.DataType)
	paramType, ok := normalizeRedisParamType(cfg.ParamType)
	if !ok {
		return nil, validation.New([]validation.FieldIssue{
			{Field: "queryConfig.paramType", MsgID: "validate.dataset_redis_param_type_invalid"},
		})
	}
	cfg.ParamType = paramType

	cfg.Key = strings.TrimSpace(cfg.Key)
	if cfg.Key != "" && len(cfg.Keys) == 0 {
		if parsedKeys, parsedFields, unpacked := tryUnpackCompoundRedisKey(cfg.Key); unpacked {
			cfg.Keys = parsedKeys
			if len(cfg.Fields) == 0 && len(parsedFields) > 0 {
				cfg.Fields = parsedFields
			}
			cfg.Key = ""
		}
	}
	cfg.Keys = cleanStringList(cfg.Keys)
	cfg.Fields = cleanStringList(cfg.Fields)

	if cfg.ParamType == RedisParamTypeFixed && cfg.Key == "" && len(cfg.Keys) == 0 {
		return nil, validation.New([]validation.FieldIssue{
			{Field: "queryConfig.keys", MsgID: "validate.dataset_redis_key_required"},
		})
	}

	normalized, _ := json.Marshal(cfg)
	return normalized, nil
}

func normalizeRedisDataType(dt string) string {
	switch strings.ToLower(strings.TrimSpace(dt)) {
	case "", "1", "string":
		return "string"
	case "2", "hash":
		return "hash"
	case "list":
		return "list"
	case "zset":
		return "zset"
	default:
		return strings.ToLower(strings.TrimSpace(dt))
	}
}

func normalizeRedisParamType(pt string) (string, bool) {
	switch strings.ToLower(strings.TrimSpace(pt)) {
	case "", "1", RedisParamTypeFixed:
		return RedisParamTypeFixed, true
	case "2", RedisParamTypeDynamic:
		return RedisParamTypeDynamic, true
	default:
		return "", false
	}
}

func cleanStringList(items StringList) StringList {
	if len(items) == 0 {
		return nil
	}
	out := make(StringList, 0, len(items))
	for _, s := range items {
		if ts := strings.TrimSpace(s); ts != "" {
			out = append(out, ts)
		}
	}
	if len(out) == 0 {
		return nil
	}
	return out
}

// tryUnpackCompoundRedisKey parses CDP-style JSON key expressions such as '["k1","k2"]'
// or '{"key":["h1"],"field":["f1","f2"]}'.
func tryUnpackCompoundRedisKey(raw string) (StringList, StringList, bool) {
	trimmed := strings.TrimSpace(raw)
	if strings.HasPrefix(trimmed, "[") {
		var keys []string
		if json.Unmarshal([]byte(trimmed), &keys) == nil {
			return cleanStringList(keys), nil, true
		}
	}
	if strings.HasPrefix(trimmed, "{") && !strings.HasPrefix(trimmed, "{{") {
		var compound struct {
			Key    StringList `json:"key"`
			Keys   StringList `json:"keys"`
			Field  StringList `json:"field"`
			Fields StringList `json:"fields"`
		}
		if json.Unmarshal([]byte(trimmed), &compound) == nil {
			ks := compound.Keys
			if len(ks) == 0 {
				ks = compound.Key
			}
			fs := compound.Fields
			if len(fs) == 0 {
				fs = compound.Field
			}
			if len(ks) > 0 || len(fs) > 0 {
				return cleanStringList(ks), cleanStringList(fs), true
			}
		}
	}
	return nil, nil, false
}

func resolveRedisKeysAndFields(qCfg RedisQueryConfig, params map[string]string) ([]string, []string, bool, error) {
	tplParams := mergeStringParams(qCfg.DynamicTestData, params)
	typedParams := mergeTypedParams(qCfg.DynamicTestData, params)
	paramType, _ := normalizeRedisParamType(qCfg.ParamType)
	isBatchMode := len(qCfg.Keys) > 0 || paramType == RedisParamTypeDynamic

	rawCandidates := make([]string, 0, len(qCfg.Keys)+1)
	if len(qCfg.Keys) > 0 {
		rawCandidates = append(rawCandidates, qCfg.Keys...)
	} else if strings.TrimSpace(qCfg.Key) != "" {
		rawCandidates = append(rawCandidates, strings.TrimSpace(qCfg.Key))
	}

	keys := make([]string, 0, len(rawCandidates))
	fields := make([]string, 0, len(qCfg.Fields))

	for _, cand := range rawCandidates {
		rendered := strings.TrimSpace(renderTemplate(cand, tplParams))
		if rendered == "" || templateVarTokenRegexp.MatchString(rendered) {
			continue
		}
		if unpackedKeys, unpackedFields, ok := tryUnpackCompoundRedisKey(rendered); ok {
			isBatchMode = true
			keys = append(keys, unpackedKeys...)
			fields = append(fields, unpackedFields...)
			continue
		}
		keys = append(keys, rendered)
	}

	for _, f := range qCfg.Fields {
		rendered := strings.TrimSpace(renderTemplate(f, tplParams))
		if rendered == "" || templateVarTokenRegexp.MatchString(rendered) {
			continue
		}
		if strings.HasPrefix(rendered, "[") {
			var arr []string
			if json.Unmarshal([]byte(rendered), &arr) == nil {
				for _, item := range arr {
					if ti := strings.TrimSpace(item); ti != "" {
						fields = append(fields, ti)
					}
				}
				continue
			}
		}
		fields = append(fields, rendered)
	}

	if len(keys) == 0 && len(typedParams) > 0 {
		for _, kName := range []string{"keys", "key"} {
			if rawVal, exists := typedParams[kName]; exists {
				keys = append(keys, extractParamStrings(rawVal)...)
				if len(keys) > 0 {
					isBatchMode = true
					break
				}
			}
		}
	}
	if len(fields) == 0 && len(typedParams) > 0 {
		for _, fName := range []string{"fields", "field"} {
			if rawVal, exists := typedParams[fName]; exists {
				fields = append(fields, extractParamStrings(rawVal)...)
				if len(fields) > 0 {
					break
				}
			}
		}
	}

	if len(keys) > 1 {
		isBatchMode = true
	}
	if len(keys) == 0 {
		return nil, nil, false, fmt.Errorf("Redis 数据集未解析到有效的 key（请检查 keys/key 或动态参数 dynamicTestData）")
	}
	return keys, fields, isBatchMode, nil
}

func extractParamStrings(v any) []string {
	switch t := v.(type) {
	case nil:
		return nil
	case string:
		ts := strings.TrimSpace(t)
		if ts == "" {
			return nil
		}
		if strings.HasPrefix(ts, "[") {
			var arr []string
			if json.Unmarshal([]byte(ts), &arr) == nil {
				return cleanStringList(arr)
			}
		}
		return []string{ts}
	case []string:
		return cleanStringList(t)
	case []any:
		out := make([]string, 0, len(t))
		for _, item := range t {
			if s := strings.TrimSpace(stringifyDynamicValue(item)); s != "" {
				out = append(out, s)
			}
		}
		return out
	default:
		if s := strings.TrimSpace(stringifyDynamicValue(t)); s != "" {
			return []string{s}
		}
		return nil
	}
}

func (e *RedisExecutor) Execute(ctx context.Context, ds *datasource.Datasource, qRaw json.RawMessage, params map[string]string) (any, string, error) {
	var qCfg RedisQueryConfig
	if err := json.Unmarshal(qRaw, &qCfg); err != nil {
		return nil, "", fmt.Errorf("解析 Redis 数据集配置失败: %w", err)
	}

	keys, fields, isBatchMode, err := resolveRedisKeysAndFields(qCfg, params)
	if err != nil {
		return nil, "", err
	}

	client, err := datasource.AcquireRedisPool(ds)
	if err != nil {
		return nil, "", err
	}

	return executeRedisCommands(ctx, client, normalizeRedisDataType(qCfg.DataType), keys, fields, isBatchMode, qCfg.Limit)
}

func executeRedisCommands(
	ctx context.Context,
	client redis.Cmdable,
	dt string,
	keys []string,
	fields []string,
	isBatchMode bool,
	rawLimit int64,
) (any, string, error) {
	limit := rawLimit
	if limit <= 0 || limit > maxPreviewRows {
		limit = maxPreviewRows
	}

	switch dt {
	case "string":
		if !isBatchMode && len(keys) == 1 {
			val, err := client.Get(ctx, keys[0]).Result()
			if err != nil {
				return nil, "", fmt.Errorf("Redis GET 失败: %w", err)
			}
			var parsed any
			if json.Unmarshal([]byte(val), &parsed) == nil {
				return parsed, "", nil
			}
			return map[string]any{"key": keys[0], "value": val}, "", nil
		}
		vals, err := client.MGet(ctx, keys...).Result()
		if err != nil {
			return nil, "", fmt.Errorf("Redis MGET 失败: %w", err)
		}
		out := make([]map[string]any, 0, len(keys))
		for i, k := range keys {
			var v any
			if i < len(vals) {
				v = vals[i]
			}
			out = append(out, map[string]any{
				"key":   k,
				"value": v,
			})
		}
		return out, "", nil

	case "hash":
		if len(fields) > 0 {
			out := make([]map[string]any, 0, len(keys)*len(fields))
			for _, hk := range keys {
				vals, err := client.HMGet(ctx, hk, fields...).Result()
				if err != nil {
					return nil, "", fmt.Errorf("Redis HMGET 失败 (%s): %w", hk, err)
				}
				for i, f := range fields {
					var v any
					if i < len(vals) {
						v = vals[i]
					}
					out = append(out, map[string]any{
						"key":   hk,
						"field": f,
						"value": v,
					})
				}
			}
			return out, "", nil
		}
		if !isBatchMode && len(keys) == 1 {
			m, err := client.HGetAll(ctx, keys[0]).Result()
			if err != nil {
				return nil, "", fmt.Errorf("Redis HGETALL 失败: %w", err)
			}
			out := make(map[string]any, len(m))
			for k, v := range m {
				out[k] = v
			}
			return out, "", nil
		}
		out := make([]map[string]any, 0)
		for _, hk := range keys {
			m, err := client.HGetAll(ctx, hk).Result()
			if err != nil {
				return nil, "", fmt.Errorf("Redis HGETALL 失败 (%s): %w", hk, err)
			}
			fKeys := make([]string, 0, len(m))
			for fk := range m {
				fKeys = append(fKeys, fk)
			}
			sort.Strings(fKeys)
			for _, fk := range fKeys {
				out = append(out, map[string]any{
					"key":   hk,
					"field": fk,
					"value": m[fk],
				})
			}
		}
		return out, "", nil

	case "list":
		out := make([]map[string]any, 0)
		for _, lk := range keys {
			items, err := client.LRange(ctx, lk, 0, limit-1).Result()
			if err != nil {
				return nil, "", fmt.Errorf("Redis LRANGE 失败 (%s): %w", lk, err)
			}
			for i, v := range items {
				row := map[string]any{"index": i, "value": v}
				if isBatchMode || len(keys) > 1 {
					row["key"] = lk
				}
				out = append(out, row)
			}
		}
		return out, "", nil

	case "zset":
		out := make([]map[string]any, 0)
		for _, zk := range keys {
			items, err := client.ZRangeWithScores(ctx, zk, 0, limit-1).Result()
			if err != nil {
				return nil, "", fmt.Errorf("Redis ZRANGE 失败 (%s): %w", zk, err)
			}
			for _, z := range items {
				row := map[string]any{"member": z.Member, "score": z.Score}
				if isBatchMode || len(keys) > 1 {
					row["key"] = zk
				}
				out = append(out, row)
			}
		}
		return out, "", nil

	default:
		return nil, "", fmt.Errorf("不支持的 Redis 数据类型: %s", dt)
	}
}
