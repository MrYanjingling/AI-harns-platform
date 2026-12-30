package dataset

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"math"
	"net"
	"net/http"
	"net/url"
	"regexp"
	"strconv"
	"strings"
	"time"

	"harns-platform/pkg/twin/datasource"
)

var limitClauseTailRegexp = regexp.MustCompile(`(?i)\b(limit|offset|top|first|next)\s*\(?\s*$`)

func init() {
	RegisterExecutor(&DatabaseExecutor{})
}

// DatabaseExecutor handles query validation and read-only SQL/table execution across all 9 supported database types.
type DatabaseExecutor struct {
	BaseExecutor
}

func (e *DatabaseExecutor) Type() string { return datasource.TypeDatabase }

func (e *DatabaseExecutor) ValidateQuery(rawQuery json.RawMessage) (json.RawMessage, error) {
	var cfg DatabaseQueryConfig
	if err := json.Unmarshal(rawQuery, &cfg); err != nil {
		return nil, mapQueryUnmarshalError(err)
	}
	cfg.Mode = strings.ToLower(strings.TrimSpace(cfg.Mode))
	if cfg.Mode == "" {
		if strings.TrimSpace(cfg.SQL) != "" {
			cfg.Mode = "sql"
		} else {
			cfg.Mode = "table"
		}
	}
	cfg.Table = strings.TrimSpace(cfg.Table)
	cfg.SQL = strings.TrimSpace(cfg.SQL)
	if cfg.Mode == "table" {
		cfg.SQL = ""
		cfg.DynamicTestData = nil
	} else {
		cfg.Table = ""
		if err := ValidateReadOnlySQL(cfg.SQL); err != nil {
			return nil, err
		}
	}
	if cfg.Limit <= 0 {
		cfg.Limit = defaultDatabaseQueryLimit
	}
	normalized, _ := json.Marshal(cfg)
	return normalized, nil
}

func (e *DatabaseExecutor) Execute(ctx context.Context, ds *datasource.Datasource, qRaw json.RawMessage, params map[string]string) (any, string, error) {
	ctx = datasource.WithDatasourceID(ctx, ds.ID)
	dbType := strings.ToLower(strings.TrimSpace(ds.DBType))
	if dbType == "" {
		dbType = datasource.DBTypeMySQL
	}
	if !datasource.IsValidDBType(dbType) {
		return nil, "", fmt.Errorf("不支持的数据库子类型: %s", dbType)
	}

	var dsCfg datasource.DatabaseConfig
	if err := json.Unmarshal(ds.Config, &dsCfg); err != nil {
		return nil, "", fmt.Errorf("解析数据库数据源配置失败: %w", err)
	}
	var qCfg DatabaseQueryConfig
	if err := json.Unmarshal(qRaw, &qCfg); err != nil {
		return nil, "", fmt.Errorf("解析数据库数据集配置失败: %w", err)
	}

	limit := qCfg.Limit
	if limit <= 0 {
		limit = defaultDatabaseQueryLimit
	}

	querySQL, err := buildDatabaseQuerySQL(dbType, dsCfg, qCfg, params, limit)
	if err != nil {
		return nil, "", err
	}

	var result any
	var execErr error
	switch dbType {
	case datasource.DBTypeMySQL,
		datasource.DBTypePostgreSQL,
		datasource.DBTypeKingbase,
		datasource.DBTypeSQLServer,
		datasource.DBTypeOracle,
		datasource.DBTypeDM:
		result, execErr = executeRelationalSQL(ctx, ds, querySQL, limit)
	case datasource.DBTypeClickHouse:
		result, execErr = executeClickHouseHTTP(ctx, dsCfg, querySQL, limit)
	case datasource.DBTypeTDengine:
		result, execErr = executeTDengineHTTP(ctx, dsCfg, querySQL, limit)
	case datasource.DBTypeInfluxDB:
		result, execErr = executeInfluxDBHTTP(ctx, dsCfg, querySQL, limit)
	default:
		return nil, "", fmt.Errorf("不支持的数据库子类型: %s", dbType)
	}
	if execErr != nil {
		return nil, "", execErr
	}
	if script := strings.TrimSpace(qCfg.TransformScript); script != "" {
		transformed, err := ApplyTransformScript(result, script)
		if err != nil {
			return nil, "", err
		}
		result = transformed
	}
	return result, "", nil
}

func buildDatabaseQuerySQL(dbType string, dsCfg datasource.DatabaseConfig, qCfg DatabaseQueryConfig, params map[string]string, limit int) (string, error) {
	mode := strings.ToLower(strings.TrimSpace(qCfg.Mode))
	if mode == "" {
		if strings.TrimSpace(qCfg.SQL) != "" {
			mode = "sql"
		} else {
			mode = "table"
		}
	}

	if mode == "table" {
		tbl := strings.TrimSpace(qCfg.Table)
		if tbl == "" {
			return "", fmt.Errorf("请指定要查询的表名 table")
		}
		if !safeIdentRegexp.MatchString(tbl) {
			return "", fmt.Errorf("表名格式无效: %s", tbl)
		}
		if !strings.Contains(tbl, ".") {
			if schema := strings.TrimSpace(dsCfg.Schema); schema != "" && safeIdentRegexp.MatchString(schema) {
				if dbType == datasource.DBTypePostgreSQL || dbType == datasource.DBTypeKingbase || dbType == datasource.DBTypeSQLServer || dbType == datasource.DBTypeDM {
					tbl = schema + "." + tbl
				}
			}
		}
		quoted := quoteTableIdentifier(dbType, tbl)
		switch dbType {
		case datasource.DBTypeSQLServer:
			return fmt.Sprintf("SELECT TOP (%d) * FROM %s", limit, quoted), nil
		case datasource.DBTypeOracle:
			return fmt.Sprintf("SELECT * FROM %s WHERE ROWNUM <= %d", quoted, limit), nil
		default:
			return fmt.Sprintf("SELECT * FROM %s LIMIT %d", quoted, limit), nil
		}
	}

	rawSQL := strings.TrimSpace(qCfg.SQL)
	if rawSQL == "" {
		return "", fmt.Errorf("SQL 查询语句不能为空")
	}
	typedParams := mergeTypedParams(qCfg.DynamicTestData, params)
	boundSQL, err := BindDynamicSQL(dbType, rawSQL, typedParams)
	if err != nil {
		return "", err
	}
	if err := ValidateReadOnlySQL(boundSQL); err != nil {
		return "", err
	}
	return strings.TrimRight(boundSQL, "; \t\r\n"), nil
}

func quoteTableIdentifier(dbType, tbl string) string {
	parts := strings.Split(tbl, ".")
	for i, p := range parts {
		switch dbType {
		case datasource.DBTypeMySQL, datasource.DBTypeClickHouse, datasource.DBTypeTDengine:
			parts[i] = "`" + p + "`"
		case datasource.DBTypeSQLServer:
			parts[i] = "[" + p + "]"
		case datasource.DBTypeOracle:
			parts[i] = p
		default:
			parts[i] = `"` + p + `"`
		}
	}
	return strings.Join(parts, ".")
}

// BindDynamicSQL safely substitutes {{param}} placeholders inside a read-only SQL template
// using merged dynamicTestData and runtime params, handling both quoted ('{{p}}') and unquoted ({{p}}) occurrences.
func BindDynamicSQL(dbType, sqlTemplate string, params map[string]any) (string, error) {
	if !strings.Contains(sqlTemplate, "{{") {
		return sqlTemplate, nil
	}
	escapeBackslash := dbType == datasource.DBTypeMySQL || dbType == datasource.DBTypeClickHouse || dbType == datasource.DBTypeTDengine
	numericBool := dbType == datasource.DBTypeSQLServer || dbType == datasource.DBTypeOracle || dbType == datasource.DBTypeDM

	var out strings.Builder
	out.Grow(len(sqlTemplate) + 32)

	inSingle := false
	inDouble := false
	n := len(sqlTemplate)

	for i := 0; i < n; {
		ch := sqlTemplate[i]
		if !inDouble && ch == '\'' {
			if inSingle && i+1 < n && sqlTemplate[i+1] == '\'' {
				out.WriteString("''")
				i += 2
				continue
			}
			inSingle = !inSingle
			out.WriteByte(ch)
			i++
			continue
		}
		if !inSingle && escapeBackslash && ch == '\\' && i+1 < n {
			out.WriteByte(ch)
			out.WriteByte(sqlTemplate[i+1])
			i += 2
			continue
		}
		if !inSingle && ch == '"' {
			inDouble = !inDouble
			out.WriteByte(ch)
			i++
			continue
		}

		if ch == '{' && i+1 < n && sqlTemplate[i+1] == '{' {
			loc := templateVarTokenRegexp.FindStringSubmatchIndex(sqlTemplate[i:])
			if loc != nil && loc[0] == 0 {
				varName := sqlTemplate[i+loc[2] : i+loc[3]]
				val, ok := params[varName]
				if !ok {
					return "", fmt.Errorf("缺少 SQL 动态参数 %q（请在 params 或 dynamicTestData 中提供）", varName)
				}
				if inSingle {
					sVal := stringifyDynamicValue(val)
					if strings.ContainsRune(sVal, '\x00') {
						return "", fmt.Errorf("SQL 动态参数 %q 包含非法空字符", varName)
					}
					out.WriteString(escapeSQLStringContent(sVal, escapeBackslash))
				} else if inDouble {
					sVal := stringifyDynamicValue(val)
					if strings.ContainsRune(sVal, '\x00') {
						return "", fmt.Errorf("SQL 动态参数 %q 包含非法空字符", varName)
					}
					out.WriteString(strings.ReplaceAll(sVal, `"`, `""`))
				} else {
					prefix := out.String()
					inParens := strings.HasSuffix(strings.TrimRight(prefix, " \t\r\n"), "(")
					afterLimit := limitClauseTailRegexp.MatchString(prefix)
					lit, err := formatSQLLiteral(val, escapeBackslash, numericBool, inParens, afterLimit)
					if err != nil {
						return "", fmt.Errorf("SQL 动态参数 %q 值无效: %w", varName, err)
					}
					out.WriteString(lit)
				}
				i += loc[1]
				continue
			}
		}

		out.WriteByte(ch)
		i++
	}
	return out.String(), nil
}

func escapeSQLStringContent(s string, escapeBackslash bool) string {
	if escapeBackslash {
		s = strings.ReplaceAll(s, `\`, `\\`)
	}
	return strings.ReplaceAll(s, `'`, `''`)
}

func formatSQLLiteral(v any, escapeBackslash, numericBool, inParens, afterLimit bool) (string, error) {
	switch t := v.(type) {
	case nil:
		return "NULL", nil
	case bool:
		if numericBool {
			if t {
				return "1", nil
			}
			return "0", nil
		}
		if t {
			return "TRUE", nil
		}
		return "FALSE", nil
	case json.Number:
		raw := strings.TrimSpace(t.String())
		if _, err := strconv.ParseFloat(raw, 64); err != nil {
			return "", fmt.Errorf("非法数值 %q", raw)
		}
		return raw, nil
	case int:
		return strconv.Itoa(t), nil
	case int64:
		return strconv.FormatInt(t, 10), nil
	case float64:
		if math.IsNaN(t) || math.IsInf(t, 0) {
			return "", fmt.Errorf("非法浮点数")
		}
		return strconv.FormatFloat(t, 'f', -1, 64), nil
	case string:
		if strings.ContainsRune(t, '\x00') {
			return "", fmt.Errorf("包含非法空字符")
		}
		if afterLimit {
			if n, err := strconv.ParseInt(strings.TrimSpace(t), 10, 64); err == nil && n >= 0 {
				return strconv.FormatInt(n, 10), nil
			}
		}
		return "'" + escapeSQLStringContent(t, escapeBackslash) + "'", nil
	case []string:
		if len(t) == 0 {
			return "", fmt.Errorf("数组参数不能为空")
		}
		parts := make([]string, 0, len(t))
		for _, item := range t {
			lit, err := formatSQLLiteral(item, escapeBackslash, numericBool, true, false)
			if err != nil {
				return "", err
			}
			parts = append(parts, lit)
		}
		joined := strings.Join(parts, ", ")
		if inParens {
			return joined, nil
		}
		return "(" + joined + ")", nil
	case []any:
		if len(t) == 0 {
			return "", fmt.Errorf("数组参数不能为空")
		}
		parts := make([]string, 0, len(t))
		for _, item := range t {
			lit, err := formatSQLLiteral(item, escapeBackslash, numericBool, true, false)
			if err != nil {
				return "", err
			}
			parts = append(parts, lit)
		}
		joined := strings.Join(parts, ", ")
		if inParens {
			return joined, nil
		}
		return "(" + joined + ")", nil
	default:
		s := fmt.Sprint(t)
		return "'" + escapeSQLStringContent(s, escapeBackslash) + "'", nil
	}
}

func executeRelationalSQL(ctx context.Context, ds *datasource.Datasource, querySQL string, limit int) ([]map[string]any, error) {
	db, err := datasource.AcquireSQLPool(ds)
	if err != nil {
		return nil, err
	}

	rows, err := db.QueryContext(ctx, querySQL)
	if err != nil {
		return nil, fmt.Errorf("SQL 执行失败: %w", err)
	}
	defer func() { _ = rows.Close() }()

	cols, err := rows.Columns()
	if err != nil {
		return nil, fmt.Errorf("读取列信息失败: %w", err)
	}

	result := make([]map[string]any, 0)
	for rows.Next() && len(result) < limit {
		rawVals := make([]any, len(cols))
		scanArgs := make([]any, len(cols))
		for i := range rawVals {
			scanArgs[i] = &rawVals[i]
		}
		if err := rows.Scan(scanArgs...); err != nil {
			return nil, fmt.Errorf("扫描行数据失败: %w", err)
		}
		rowMap := make(map[string]any, len(cols))
		for i, col := range cols {
			rowMap[col] = normalizeSQLValue(rawVals[i])
		}
		result = append(result, rowMap)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("读取结果集失败: %w", err)
	}
	return result, nil
}

func resolveDBHTTPScheme(cfg datasource.DatabaseConfig) string {
	if cfg.TLSEnabled() {
		return "https"
	}
	if q, err := url.ParseQuery(strings.TrimSpace(cfg.Params)); err == nil {
		if strings.EqualFold(q.Get("scheme"), "https") ||
			strings.EqualFold(q.Get("tls"), "true") ||
			strings.EqualFold(q.Get("ssl"), "true") {
			return "https"
		}
	}
	return "http"
}

func newDBHTTPClient(ctx context.Context, cfg datasource.DatabaseConfig) (*http.Client, error) {
	client, err := datasource.BuildHTTPClientForContext(ctx, datasource.HTTPConfig{
		TimeoutMs: int(defaultExecTimeout / time.Millisecond),
		TLS:       cfg.TLS,
	})
	if err != nil {
		return nil, fmt.Errorf("数据库 HTTP TLS 配置无效: %w", err)
	}
	return client, nil
}

func executeClickHouseHTTP(ctx context.Context, cfg datasource.DatabaseConfig, querySQL string, limit int) ([]map[string]any, error) {
	host, port, parseErr := datasource.ParseHostPort(cfg.Address, datasource.DefaultPortForDBType(datasource.DBTypeClickHouse))
	if parseErr != nil {
		return nil, fmt.Errorf("ClickHouse address 无效: %v", parseErr)
	}
	scheme := resolveDBHTTPScheme(cfg)
	qv := url.Values{}
	if db := strings.TrimSpace(cfg.Database); db != "" {
		qv.Set("database", db)
	}
	qv.Set("default_format", "JSON")

	endpoint := fmt.Sprintf("%s://%s/?%s", scheme, net.JoinHostPort(host, strconv.Itoa(port)), qv.Encode())
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, endpoint, strings.NewReader(querySQL))
	if err != nil {
		return nil, fmt.Errorf("构造 ClickHouse 请求失败: %w", err)
	}
	req.Header.Set("Content-Type", "text/plain; charset=utf-8")
	if strings.TrimSpace(cfg.Username) != "" {
		req.Header.Set("X-ClickHouse-User", strings.TrimSpace(cfg.Username))
		req.SetBasicAuth(strings.TrimSpace(cfg.Username), cfg.Password)
	}
	if cfg.Password != "" {
		req.Header.Set("X-ClickHouse-Key", cfg.Password)
	}

	client, clientErr := newDBHTTPClient(ctx, cfg)
	if clientErr != nil {
		return nil, clientErr
	}
	resp, err := client.Do(req)
	if err != nil {
		return nil, fmt.Errorf("ClickHouse 请求失败: %w", err)
	}
	defer func() { _ = resp.Body.Close() }()

	raw, err := io.ReadAll(io.LimitReader(resp.Body, maxHTTPBodyBytes))
	if err != nil {
		return nil, fmt.Errorf("读取 ClickHouse 响应失败: %w", err)
	}
	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return nil, fmt.Errorf("ClickHouse 查询异常 (状态码 %d): %s", resp.StatusCode, strings.TrimSpace(string(raw)))
	}

	dec := json.NewDecoder(bytes.NewReader(raw))
	dec.UseNumber()
	var payload struct {
		Data []map[string]any `json:"data"`
	}
	if err := dec.Decode(&payload); err != nil {
		return nil, fmt.Errorf("解析 ClickHouse JSON 响应失败: %w", err)
	}
	if len(payload.Data) > limit {
		payload.Data = payload.Data[:limit]
	}
	if payload.Data == nil {
		return []map[string]any{}, nil
	}
	return payload.Data, nil
}

func executeTDengineHTTP(ctx context.Context, cfg datasource.DatabaseConfig, querySQL string, limit int) ([]map[string]any, error) {
	host, port, parseErr := datasource.ParseHostPort(cfg.Address, 6041)
	if parseErr != nil {
		return nil, fmt.Errorf("TDengine address 无效: %v", parseErr)
	}
	portsToTry := []int{port}
	if port == 6030 {
		portsToTry = []int{6041, 6030}
	}

	var lastErr error
	for _, p := range portsToTry {
		rows, err := doTDengineRESTQuery(ctx, host, cfg, p, querySQL, limit)
		if err == nil {
			return rows, nil
		}
		lastErr = err
	}
	return nil, lastErr
}

func doTDengineRESTQuery(ctx context.Context, host string, cfg datasource.DatabaseConfig, port int, querySQL string, limit int) ([]map[string]any, error) {
	scheme := resolveDBHTTPScheme(cfg)
	dbPath := url.PathEscape(strings.TrimSpace(cfg.Database))
	endpoint := fmt.Sprintf("%s://%s/rest/sql/%s", scheme, net.JoinHostPort(host, strconv.Itoa(port)), dbPath)

	req, err := http.NewRequestWithContext(ctx, http.MethodPost, endpoint, strings.NewReader(querySQL))
	if err != nil {
		return nil, fmt.Errorf("构造 TDengine 请求失败: %w", err)
	}
	req.Header.Set("Content-Type", "text/plain; charset=utf-8")
	if strings.TrimSpace(cfg.Username) != "" {
		req.SetBasicAuth(strings.TrimSpace(cfg.Username), cfg.Password)
	} else if cfg.Password != "" {
		req.Header.Set("Authorization", "Taosd "+cfg.Password)
	}

	client, clientErr := newDBHTTPClient(ctx, cfg)
	if clientErr != nil {
		return nil, clientErr
	}
	resp, err := client.Do(req)
	if err != nil {
		return nil, fmt.Errorf("TDengine REST 请求失败: %w", err)
	}
	defer func() { _ = resp.Body.Close() }()

	raw, err := io.ReadAll(io.LimitReader(resp.Body, maxHTTPBodyBytes))
	if err != nil {
		return nil, fmt.Errorf("读取 TDengine 响应失败: %w", err)
	}
	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return nil, fmt.Errorf("TDengine 响应异常 (状态码 %d): %s", resp.StatusCode, strings.TrimSpace(string(raw)))
	}

	dec := json.NewDecoder(bytes.NewReader(raw))
	dec.UseNumber()
	var payload struct {
		Code       int      `json:"code"`
		Status     string   `json:"status"`
		Desc       string   `json:"desc"`
		Head       []string `json:"head"`
		ColumnMeta [][]any  `json:"column_meta"`
		Data       [][]any  `json:"data"`
	}
	if err := dec.Decode(&payload); err != nil {
		return nil, fmt.Errorf("解析 TDengine JSON 响应失败: %w", err)
	}
	if payload.Code != 0 && !strings.EqualFold(payload.Status, "succ") {
		return nil, fmt.Errorf("TDengine 执行失败 (%d): %s", payload.Code, payload.Desc)
	}

	cols := make([]string, 0, len(payload.ColumnMeta)+len(payload.Head))
	if len(payload.ColumnMeta) > 0 {
		for _, cm := range payload.ColumnMeta {
			if len(cm) > 0 {
				cols = append(cols, fmt.Sprint(cm[0]))
			}
		}
	} else {
		cols = append(cols, payload.Head...)
	}

	result := make([]map[string]any, 0, len(payload.Data))
	for _, row := range payload.Data {
		if len(result) >= limit {
			break
		}
		rowMap := make(map[string]any, len(cols))
		for i, col := range cols {
			if i < len(row) {
				rowMap[col] = row[i]
			}
		}
		result = append(result, rowMap)
	}
	return result, nil
}

func executeInfluxDBHTTP(ctx context.Context, cfg datasource.DatabaseConfig, querySQL string, limit int) ([]map[string]any, error) {
	host, port, parseErr := datasource.ParseHostPort(cfg.Address, datasource.DefaultPortForDBType(datasource.DBTypeInfluxDB))
	if parseErr != nil {
		return nil, fmt.Errorf("InfluxDB address 无效: %v", parseErr)
	}
	scheme := resolveDBHTTPScheme(cfg)
	baseURL := fmt.Sprintf("%s://%s", scheme, net.JoinHostPort(host, strconv.Itoa(port)))
	client, clientErr := newDBHTTPClient(ctx, cfg)
	if clientErr != nil {
		return nil, clientErr
	}

	// 1. Try InfluxDB v3 /api/v3/query_sql first.
	v3Body, _ := json.Marshal(map[string]string{
		"db":     strings.TrimSpace(cfg.Database),
		"q":      querySQL,
		"format": "json",
	})
	v3Req, err := http.NewRequestWithContext(ctx, http.MethodPost, baseURL+"/api/v3/query_sql", bytes.NewReader(v3Body))
	if err != nil {
		return nil, fmt.Errorf("构造 InfluxDB 请求失败: %w", err)
	}
	v3Req.Header.Set("Content-Type", "application/json")
	applyInfluxAuth(v3Req, cfg)

	v3Resp, err := client.Do(v3Req)
	if err != nil {
		return nil, fmt.Errorf("InfluxDB 请求失败: %w", err)
	}
	v3Raw, readErr := io.ReadAll(io.LimitReader(v3Resp.Body, maxHTTPBodyBytes))
	_ = v3Resp.Body.Close()
	if readErr != nil {
		return nil, fmt.Errorf("读取 InfluxDB 响应失败: %w", readErr)
	}

	if v3Resp.StatusCode >= 200 && v3Resp.StatusCode < 300 {
		dec := json.NewDecoder(bytes.NewReader(v3Raw))
		dec.UseNumber()
		var rows []map[string]any
		if err := dec.Decode(&rows); err != nil && err != io.EOF {
			return nil, fmt.Errorf("解析 InfluxDB v3 响应失败: %w", err)
		}
		if len(rows) > limit {
			rows = rows[:limit]
		}
		if rows == nil {
			return []map[string]any{}, nil
		}
		return rows, nil
	}

	// If v3 endpoint does not exist (InfluxDB 1.x / 2.x returns 404 or 405), fall back to /query InfluxQL API.
	if v3Resp.StatusCode != http.StatusNotFound && v3Resp.StatusCode != http.StatusMethodNotAllowed {
		return nil, fmt.Errorf("InfluxDB 查询异常 (状态码 %d): %s", v3Resp.StatusCode, strings.TrimSpace(string(v3Raw)))
	}

	qv := url.Values{}
	qv.Set("db", strings.TrimSpace(cfg.Database))
	qv.Set("q", querySQL)
	v1Req, err := http.NewRequestWithContext(ctx, http.MethodGet, baseURL+"/query?"+qv.Encode(), nil)
	if err != nil {
		return nil, fmt.Errorf("构造 InfluxDB v1 请求失败: %w", err)
	}
	applyInfluxAuth(v1Req, cfg)

	v1Resp, err := client.Do(v1Req)
	if err != nil {
		return nil, fmt.Errorf("InfluxDB v1 请求失败: %w", err)
	}
	defer func() { _ = v1Resp.Body.Close() }()

	v1Raw, err := io.ReadAll(io.LimitReader(v1Resp.Body, maxHTTPBodyBytes))
	if err != nil {
		return nil, fmt.Errorf("读取 InfluxDB v1 响应失败: %w", err)
	}
	if v1Resp.StatusCode < 200 || v1Resp.StatusCode >= 300 {
		return nil, fmt.Errorf("InfluxDB 查询异常 (状态码 %d): %s", v1Resp.StatusCode, strings.TrimSpace(string(v1Raw)))
	}

	dec := json.NewDecoder(bytes.NewReader(v1Raw))
	dec.UseNumber()
	var v1Payload struct {
		Error   string `json:"error"`
		Results []struct {
			Error  string `json:"error"`
			Series []struct {
				Name    string            `json:"name"`
				Tags    map[string]string `json:"tags"`
				Columns []string          `json:"columns"`
				Values  [][]any           `json:"values"`
			} `json:"series"`
		} `json:"results"`
	}
	if err := dec.Decode(&v1Payload); err != nil {
		return nil, fmt.Errorf("解析 InfluxDB 响应失败: %w", err)
	}
	if v1Payload.Error != "" {
		return nil, fmt.Errorf("InfluxDB 执行错误: %s", v1Payload.Error)
	}

	result := make([]map[string]any, 0)
	for _, r := range v1Payload.Results {
		if r.Error != "" {
			return nil, fmt.Errorf("InfluxDB 执行错误: %s", r.Error)
		}
		for _, s := range r.Series {
			for _, vals := range s.Values {
				if len(result) >= limit {
					return result, nil
				}
				rowMap := make(map[string]any, len(s.Columns)+len(s.Tags))
				for tk, tv := range s.Tags {
					rowMap[tk] = tv
				}
				for i, col := range s.Columns {
					if i < len(vals) {
						rowMap[col] = vals[i]
					}
				}
				result = append(result, rowMap)
			}
		}
	}
	return result, nil
}

func applyInfluxAuth(req *http.Request, cfg datasource.DatabaseConfig) {
	user := strings.TrimSpace(cfg.Username)
	if user != "" && !strings.EqualFold(user, "token") && !strings.EqualFold(user, "bearer") {
		req.SetBasicAuth(user, cfg.Password)
		return
	}
	if cfg.Password != "" {
		if strings.EqualFold(user, "token") {
			req.Header.Set("Authorization", "Token "+cfg.Password)
		} else {
			req.Header.Set("Authorization", "Bearer "+cfg.Password)
		}
	}
}
