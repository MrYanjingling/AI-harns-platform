package dataset

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"regexp"
	"sort"
	"strconv"
	"strings"
	"sync"
	"time"

	"harns-platform/pkg/twin/datasource"
	"harns-platform/pkg/twin/validation"
)

const (
	defaultExecTimeout        = 15 * time.Second
	maxPreviewRows            = 100
	defaultDatabaseQueryLimit = 10
	maxHTTPBodyBytes          = 4 << 20 // 4 MiB
)

var (
	safeIdentRegexp        = regexp.MustCompile(`^[a-zA-Z0-9_]+(\.[a-zA-Z0-9_]+)?$`)
	writeSQLRegexp         = regexp.MustCompile(`(?i)\b(insert|update|delete|drop|alter|create|truncate|replace|grant|revoke|call|exec|into\s+outfile)\b`)
	readOnlyPrefixRegexp   = regexp.MustCompile(`(?is)^(select|with|show|explain|describe|desc)(\s|$)`)
	templateVarTokenRegexp = regexp.MustCompile(`\$?\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}`)
)

// Executor defines the per-type plugin interface for dataset query validation,
// execution, and lifecycle hooks (symmetric with datasource.Provider).
type Executor interface {
	Type() string
	ValidateQuery(rawQuery json.RawMessage) (json.RawMessage, error)
	Execute(ctx context.Context, ds *datasource.Datasource, rawQuery json.RawMessage, params map[string]string) (data any, message string, err error)

	// Lifecycle hooks invoked by Service on CRUD state transitions.
	OnCreated(ctx context.Context, d *Dataset) error
	OnUpdated(ctx context.Context, oldD, newD *Dataset) error
	OnStatusChanged(ctx context.Context, d *Dataset, status int) error
	OnDeleted(ctx context.Context, d *Dataset) error
}

// BaseExecutor supplies no-op lifecycle hooks for executors that do not manage
// background subscriptions or polling schedules.
type BaseExecutor struct{}

func (BaseExecutor) OnCreated(_ context.Context, _ *Dataset) error              { return nil }
func (BaseExecutor) OnUpdated(_ context.Context, _, _ *Dataset) error           { return nil }
func (BaseExecutor) OnStatusChanged(_ context.Context, _ *Dataset, _ int) error { return nil }
func (BaseExecutor) OnDeleted(_ context.Context, _ *Dataset) error              { return nil }

var (
	execMu    sync.RWMutex
	executors = map[string]Executor{}
)

// RegisterExecutor registers a dataset Executor by its Type().
func RegisterExecutor(e Executor) {
	if e == nil || e.Type() == "" {
		return
	}
	execMu.Lock()
	defer execMu.Unlock()
	executors[e.Type()] = e
}

// GetExecutor looks up a registered Executor by datasource type.
func GetExecutor(dsType string) (Executor, bool) {
	execMu.RLock()
	defer execMu.RUnlock()
	e, ok := executors[dsType]
	return e, ok
}

// ExecuteDataset dispatches dataset execution to the registered Executor for ds.Type
// and infers dataShape & fieldsSchema.
func ExecuteDataset(ctx context.Context, ds *datasource.Datasource, rawQuery json.RawMessage, params map[string]string) TestResult {
	start := time.Now()
	if len(rawQuery) == 0 || !json.Valid(rawQuery) {
		return TestResult{
			OK:        false,
			DataShape: DataShapeArray,
			Fields:    []FieldSchema{},
			LatencyMs: time.Since(start).Milliseconds(),
			Message:   "queryConfig 必须是合法的 JSON",
		}
	}

	exec, ok := GetExecutor(ds.Type)
	if !ok {
		return TestResult{
			OK:        false,
			DataShape: DataShapeArray,
			Fields:    []FieldSchema{},
			LatencyMs: time.Since(start).Milliseconds(),
			Message:   fmt.Sprintf("不支持的数据源类型: %s", ds.Type),
		}
	}

	execCtx, cancel := context.WithTimeout(ctx, defaultExecTimeout)
	defer cancel()

	data, msg, err := exec.Execute(execCtx, ds, rawQuery, params)
	if err != nil {
		return TestResult{
			OK:        false,
			DataShape: DataShapeArray,
			Fields:    []FieldSchema{},
			LatencyMs: time.Since(start).Milliseconds(),
			Message:   err.Error(),
		}
	}

	shape, fields, rowCount := InferSchema(data)
	if msg == "" {
		msg = "执行成功"
	}
	responseData := data
	if ds.Type != datasource.TypeDatabase {
		responseData = truncatePreview(data)
	}
	return TestResult{
		OK:        true,
		DataShape: shape,
		Fields:    fields,
		Data:      responseData,
		RowCount:  rowCount,
		LatencyMs: time.Since(start).Milliseconds(),
		Message:   msg,
	}
}

// ValidateReadOnlySQL ensures a user-supplied SQL query is strictly read-only.
func ValidateReadOnlySQL(sqlStr string) error {
	trimmed := strings.TrimSpace(sqlStr)
	if trimmed == "" {
		return fmt.Errorf("SQL 查询语句不能为空")
	}
	noTrail := strings.TrimRight(trimmed, "; \t\r\n")
	if strings.Contains(noTrail, ";") {
		return fmt.Errorf("仅允许执行单条只读 SQL 语句")
	}
	if !readOnlyPrefixRegexp.MatchString(noTrail) {
		return fmt.Errorf("仅允许 SELECT / WITH / SHOW / EXPLAIN / DESCRIBE 只读查询")
	}
	if writeSQLRegexp.MatchString(noTrail) {
		return fmt.Errorf("SQL 包含禁止的写操作或危险关键字")
	}
	return nil
}

// ExtractByPath navigates a JSON value using dot-separated keys / array indices (e.g. "data.list").
func ExtractByPath(data any, path string) (any, error) {
	p := strings.TrimSpace(path)
	if p == "" || p == "$" {
		return data, nil
	}
	p = strings.TrimPrefix(p, "$.")
	cur := data
	for _, seg := range strings.Split(p, ".") {
		seg = strings.TrimSpace(seg)
		if seg == "" {
			continue
		}
		switch typed := cur.(type) {
		case map[string]any:
			next, ok := typed[seg]
			if !ok {
				return nil, fmt.Errorf("响应路径 %q 中未找到字段 %q", path, seg)
			}
			cur = next
		case []any:
			idx, err := strconv.Atoi(seg)
			if err != nil || idx < 0 || idx >= len(typed) {
				return nil, fmt.Errorf("响应路径 %q 中的数组下标 %q 无效", path, seg)
			}
			cur = typed[idx]
		default:
			return nil, fmt.Errorf("响应路径 %q 无法在非容器节点继续提取 %q", path, seg)
		}
	}
	return cur, nil
}

// InferSchema infers dataShape ("object" or "array"), field definitions, and row count from parsed data.
func InferSchema(data any) (string, []FieldSchema, int) {
	switch v := data.(type) {
	case []map[string]any:
		if len(v) == 0 {
			return DataShapeArray, []FieldSchema{}, 0
		}
		return DataShapeArray, fieldsFromObjects(v), len(v)
	case []any:
		if len(v) == 0 {
			return DataShapeArray, []FieldSchema{}, 0
		}
		objects := make([]map[string]any, 0, len(v))
		for _, item := range v {
			if obj, ok := item.(map[string]any); ok {
				objects = append(objects, obj)
			}
		}
		if len(objects) > 0 {
			return DataShapeArray, fieldsFromObjects(objects), len(v)
		}
		return DataShapeArray, []FieldSchema{{
			FieldKey:    "value",
			FieldName:   "value",
			ValueType:   detectValueType(v[0]),
			SampleValue: v[0],
		}}, len(v)
	case map[string]any:
		return DataShapeObject, fieldsFromObjects([]map[string]any{v}), 1
	case nil:
		return DataShapeObject, []FieldSchema{}, 0
	default:
		return DataShapeObject, []FieldSchema{{
			FieldKey:    "value",
			FieldName:   "value",
			ValueType:   detectValueType(v),
			SampleValue: v,
		}}, 1
	}
}

func fieldsFromObject(obj map[string]any) []FieldSchema {
	return fieldsFromObjects([]map[string]any{obj})
}

func fieldsFromObjects(objects []map[string]any) []FieldSchema {
	keySet := make(map[string]struct{})
	for _, obj := range objects {
		for k := range obj {
			keySet[k] = struct{}{}
		}
	}
	keys := make([]string, 0, len(keySet))
	for k := range keySet {
		keys = append(keys, k)
	}
	sort.Strings(keys)
	fields := make([]FieldSchema, 0, len(keys))
	for _, k := range keys {
		var sample any
		found := false
		for _, obj := range objects {
			val, ok := obj[k]
			if !ok || val == nil {
				continue
			}
			sample = val
			found = true
			break
		}
		if !found {
			for _, obj := range objects {
				if val, ok := obj[k]; ok {
					sample = val
					break
				}
			}
		}
		fields = append(fields, FieldSchema{
			FieldKey:    k,
			FieldName:   k,
			ValueType:   detectValueType(sample),
			SampleValue: sample,
		})
	}
	return fields
}

func detectValueType(v any) string {
	switch v.(type) {
	case bool:
		return "boolean"
	case int, int8, int16, int32, int64, uint, uint8, uint16, uint32, uint64, float32, float64, json.Number:
		return "number"
	case map[string]any:
		return "object"
	case []any, []map[string]any:
		return "array"
	default:
		return "string"
	}
}

func normalizeSQLValue(v any) any {
	switch b := v.(type) {
	case []byte:
		s := string(b)
		if f, err := strconv.ParseFloat(s, 64); err == nil && !strings.HasPrefix(s, "0") {
			return f
		}
		return s
	case time.Time:
		return b.Format(time.RFC3339)
	default:
		return v
	}
}

func renderTemplate(s string, params map[string]string) string {
	if s == "" || len(params) == 0 {
		return s
	}
	return templateVarTokenRegexp.ReplaceAllStringFunc(s, func(match string) string {
		sub := templateVarTokenRegexp.FindStringSubmatch(match)
		if len(sub) == 2 {
			if val, ok := params[sub[1]]; ok {
				return val
			}
		}
		return match
	})
}

func stringifyDynamicValue(v any) string {
	switch t := v.(type) {
	case nil:
		return ""
	case string:
		return t
	case json.Number:
		return t.String()
	case bool:
		return strconv.FormatBool(t)
	case []any, []string, map[string]any:
		b, err := json.Marshal(t)
		if err == nil {
			return string(b)
		}
		return fmt.Sprint(t)
	default:
		return fmt.Sprint(t)
	}
}

// mergeStringParams merges dataset-level dynamicTestData defaults with runtime params.
// Runtime params take precedence over dynamicTestData.
func mergeStringParams(defaults DynamicParams, runtime map[string]string) map[string]string {
	if len(defaults) == 0 && len(runtime) == 0 {
		return nil
	}
	out := make(map[string]string, len(defaults)+len(runtime))
	for k, v := range defaults {
		tk := strings.TrimSpace(k)
		if tk != "" {
			out[tk] = stringifyDynamicValue(v)
		}
	}
	for k, v := range runtime {
		tk := strings.TrimSpace(k)
		if tk != "" {
			out[tk] = v
		}
	}
	return out
}

// mergeTypedParams merges dataset-level dynamicTestData defaults with runtime string params,
// coercing runtime overrides back into numeric/boolean/array types when dynamicTestData provides a typed default.
func mergeTypedParams(defaults DynamicParams, runtime map[string]string) map[string]any {
	if len(defaults) == 0 && len(runtime) == 0 {
		return nil
	}
	out := make(map[string]any, len(defaults)+len(runtime))
	for k, v := range defaults {
		tk := strings.TrimSpace(k)
		if tk != "" {
			out[tk] = v
		}
	}
	for k, v := range runtime {
		tk := strings.TrimSpace(k)
		if tk == "" {
			continue
		}
		if prev, hasPrev := out[tk]; hasPrev {
			switch prev.(type) {
			case json.Number, float64, int, int64:
				if _, err := strconv.ParseFloat(strings.TrimSpace(v), 64); err == nil {
					out[tk] = json.Number(strings.TrimSpace(v))
					continue
				}
			case bool:
				if b, err := strconv.ParseBool(strings.TrimSpace(v)); err == nil {
					out[tk] = b
					continue
				}
			case []any, []string:
				var arr []any
				if json.Unmarshal([]byte(strings.TrimSpace(v)), &arr) == nil {
					out[tk] = arr
					continue
				}
			}
		}
		out[tk] = v
	}
	return out
}

func mapQueryUnmarshalError(err error) error {
	if errors.Is(err, ErrInvalidDynamicTestData) {
		return validation.New([]validation.FieldIssue{
			{Field: "queryConfig.dynamicTestData", MsgID: "validate.dataset_dynamic_test_data_invalid"},
		})
	}
	return validation.New([]validation.FieldIssue{
		{Field: "queryConfig", MsgID: "validate.dataset_query_config_invalid"},
	})
}

func truncatePreview(data any) any {
	switch v := data.(type) {
	case []any:
		if len(v) > maxPreviewRows {
			return v[:maxPreviewRows]
		}
	case []map[string]any:
		if len(v) > maxPreviewRows {
			return v[:maxPreviewRows]
		}
	}
	return data
}

func execSamplePayload(qRaw json.RawMessage, requiredField, label string) (any, string, error) {
	var rawMap map[string]json.RawMessage
	if err := json.Unmarshal(qRaw, &rawMap); err != nil {
		return nil, "", fmt.Errorf("解析 %s 数据集配置失败: %w", label, err)
	}
	if requiredField != "" {
		var val string
		if raw, ok := rawMap[requiredField]; ok {
			_ = json.Unmarshal(raw, &val)
		}
		if strings.TrimSpace(val) == "" {
			return nil, "", fmt.Errorf("%s 数据集必须配置 %s", label, requiredField)
		}
	}

	var responsePath string
	if raw, ok := rawMap["responsePath"]; ok {
		_ = json.Unmarshal(raw, &responsePath)
	}

	var transformScript string
	if raw, ok := rawMap["transformScript"]; ok {
		_ = json.Unmarshal(raw, &transformScript)
	}

	if sampleRaw, ok := rawMap["samplePayload"]; ok && len(sampleRaw) > 0 && string(sampleRaw) != "null" {
		var parsed any
		if err := json.Unmarshal(sampleRaw, &parsed); err != nil {
			return nil, "", fmt.Errorf("samplePayload 不是合法 JSON: %w", err)
		}
		extracted, err := extractAndTransformPayload(parsed, responsePath, transformScript)
		if err != nil {
			return nil, "", err
		}
		return extracted, fmt.Sprintf("%s 示例报文解析成功", label), nil
	}

	return map[string]any{}, fmt.Sprintf("%s 数据集配置校验通过（填写 samplePayload 可自动解析字段）", label), nil
}
