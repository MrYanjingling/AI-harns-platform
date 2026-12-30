package dataset

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"mime/multipart"
	"net/http"
	"net/url"
	"strings"

	"harns-platform/pkg/twin/datasource"
	"harns-platform/pkg/twin/validation"
)

func init() {
	RegisterExecutor(&HTTPExecutor{})
}

// HTTPExecutor handles query validation and HTTP API execution for HTTP datasets.
type HTTPExecutor struct {
	BaseExecutor
}

func (e *HTTPExecutor) Type() string { return datasource.TypeHTTP }

func (e *HTTPExecutor) ValidateQuery(rawQuery json.RawMessage) (json.RawMessage, error) {
	var cfg HTTPQueryConfig
	if err := json.Unmarshal(rawQuery, &cfg); err != nil {
		return nil, mapQueryUnmarshalError(err)
	}
	cfg.Method = strings.ToUpper(strings.TrimSpace(cfg.Method))
	if cfg.Method == "" {
		cfg.Method = http.MethodGet
	}
	cfg.Path = strings.TrimSpace(cfg.Path)
	cfg.ResponsePath = strings.TrimSpace(cfg.ResponsePath)

	cfg.BodyType = strings.ToLower(strings.TrimSpace(cfg.BodyType))
	if cfg.BodyType == "" {
		switch {
		case strings.TrimSpace(cfg.Body) != "":
			cfg.BodyType = HTTPBodyTypeJSON
		case len(cfg.FormBody) > 0:
			cfg.BodyType = HTTPBodyTypeFormURLEncoded
		default:
			cfg.BodyType = HTTPBodyTypeNone
		}
	}
	if !IsValidHTTPBodyType(cfg.BodyType) {
		return nil, validation.New([]validation.FieldIssue{
			{Field: "queryConfig.bodyType", MsgID: "validate.dataset_http_body_type_invalid"},
		})
	}
	if cfg.BodyType == HTTPBodyTypeJSON && strings.TrimSpace(cfg.Body) != "" && !isValidHTTPJSONBody(cfg.Body) {
		return nil, validation.New([]validation.FieldIssue{
			{Field: "queryConfig.body", MsgID: "validate.dataset_http_body_invalid"},
		})
	}
	normalized, _ := json.Marshal(cfg)
	return normalized, nil
}

func isValidHTTPJSONBody(body string) bool {
	if json.Valid([]byte(body)) {
		return true
	}
	// Template placeholders such as ${{value}} are not valid JSON until rendered.
	// Replace each placeholder with a numeric literal to validate the surrounding JSON.
	replaced := templateVarTokenRegexp.ReplaceAllString(body, "0")
	return json.Valid([]byte(replaced))
}

func (e *HTTPExecutor) Execute(ctx context.Context, ds *datasource.Datasource, qRaw json.RawMessage, params map[string]string) (any, string, error) {
	var dsCfg datasource.HTTPConfig
	if err := json.Unmarshal(ds.Config, &dsCfg); err != nil {
		return nil, "", fmt.Errorf("解析 HTTP 数据源配置失败: %w", err)
	}
	var qCfg HTTPQueryConfig
	if err := json.Unmarshal(qRaw, &qCfg); err != nil {
		return nil, "", fmt.Errorf("解析 HTTP 数据集配置失败: %w", err)
	}

	tplParams := mergeStringParams(qCfg.DynamicTestData, params)

	method := strings.ToUpper(strings.TrimSpace(qCfg.Method))
	if method == "" {
		method = http.MethodGet
	}
	switch method {
	case http.MethodGet, http.MethodPost, http.MethodPut, http.MethodDelete, http.MethodPatch:
	default:
		return nil, "", fmt.Errorf("不支持的 HTTP 方法: %s", method)
	}

	pathStr := renderTemplate(strings.TrimSpace(qCfg.Path), tplParams)
	targetURL := renderTemplate(strings.TrimSpace(dsCfg.BaseURL), tplParams)
	if strings.HasPrefix(pathStr, "http://") || strings.HasPrefix(pathStr, "https://") {
		targetURL = pathStr
	} else if pathStr != "" {
		targetURL = strings.TrimRight(targetURL, "/") + "/" + strings.TrimLeft(pathStr, "/")
	}
	if targetURL == "" {
		return nil, "", fmt.Errorf("HTTP 请求地址为空，请检查数据源 baseUrl 或数据集 path")
	}

	u, err := url.Parse(targetURL)
	if err != nil {
		return nil, "", fmt.Errorf("HTTP URL 格式无效: %w", err)
	}
	if len(qCfg.QueryParams) > 0 {
		qv := u.Query()
		for _, kv := range qCfg.QueryParams {
			if kv.Disabled {
				continue
			}
			k := strings.TrimSpace(renderTemplate(kv.Key, tplParams))
			if k != "" {
				qv.Set(k, renderTemplate(kv.Value, tplParams))
			}
		}
		u.RawQuery = qv.Encode()
	}

	bodyReader, defaultContentType, err := buildHTTPRequestBody(method, qCfg, tplParams)
	if err != nil {
		return nil, "", err
	}

	req, err := http.NewRequestWithContext(ctx, method, u.String(), bodyReader)
	if err != nil {
		return nil, "", fmt.Errorf("构造 HTTP 请求失败: %w", err)
	}
	datasource.ApplyHTTPAuth(req, dsCfg)
	if defaultContentType != "" && req.Header.Get("Content-Type") == "" {
		req.Header.Set("Content-Type", defaultContentType)
	}
	for k, v := range qCfg.Headers {
		if tk := strings.TrimSpace(k); tk != "" {
			req.Header.Set(tk, renderTemplate(v, tplParams))
		}
	}

	client, clientErr := datasource.BuildHTTPClientForDatasource(ds.ID, dsCfg)
	if clientErr != nil {
		return nil, "", fmt.Errorf("HTTP TLS 配置无效: %w", clientErr)
	}
	resp, err := client.Do(req)
	if err != nil {
		return nil, "", fmt.Errorf("HTTP 请求失败: %w", err)
	}
	defer func() { _ = resp.Body.Close() }()

	rawBody, err := io.ReadAll(io.LimitReader(resp.Body, maxHTTPBodyBytes))
	if err != nil {
		return nil, "", fmt.Errorf("读取 HTTP 响应失败: %w", err)
	}
	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		snippet := strings.TrimSpace(string(rawBody))
		if len(snippet) > 240 {
			snippet = snippet[:240]
		}
		return nil, "", fmt.Errorf("HTTP 响应异常 (状态码 %d): %s", resp.StatusCode, snippet)
	}

	var parsed any
	if err := json.Unmarshal(rawBody, &parsed); err != nil {
		return nil, "", fmt.Errorf("HTTP 响应不是合法 JSON: %w", err)
	}
	extracted, err := extractAndTransformPayload(parsed, qCfg.ResponsePath, qCfg.TransformScript)
	if err != nil {
		return nil, "", err
	}
	return extracted, "", nil
}

func buildHTTPRequestBody(method string, qCfg HTTPQueryConfig, tplParams map[string]string) (io.Reader, string, error) {
	if method == http.MethodGet || method == http.MethodHead {
		return nil, "", nil
	}
	bodyType := strings.ToLower(strings.TrimSpace(qCfg.BodyType))
	if bodyType == "" {
		switch {
		case strings.TrimSpace(qCfg.Body) != "":
			bodyType = HTTPBodyTypeJSON
		case len(qCfg.FormBody) > 0:
			bodyType = HTTPBodyTypeFormURLEncoded
		default:
			bodyType = HTTPBodyTypeNone
		}
	}

	switch bodyType {
	case HTTPBodyTypeNone:
		return nil, "", nil
	case HTTPBodyTypeJSON:
		bodyStr := renderTemplate(qCfg.Body, tplParams)
		if strings.TrimSpace(bodyStr) == "" {
			return nil, "", nil
		}
		return strings.NewReader(bodyStr), "application/json", nil
	case HTTPBodyTypeFormURLEncoded:
		pairs, err := resolveFormPairs(qCfg, tplParams)
		if err != nil {
			return nil, "", err
		}
		if len(pairs) == 0 {
			return nil, "", nil
		}
		vals := url.Values{}
		for _, kv := range pairs {
			vals.Add(kv.Key, kv.Value)
		}
		return strings.NewReader(vals.Encode()), "application/x-www-form-urlencoded", nil
	case HTTPBodyTypeFormData:
		pairs, err := resolveFormPairs(qCfg, tplParams)
		if err != nil {
			return nil, "", err
		}
		if len(pairs) == 0 {
			return nil, "", nil
		}
		var buf bytes.Buffer
		mw := multipart.NewWriter(&buf)
		for _, kv := range pairs {
			if err := mw.WriteField(kv.Key, kv.Value); err != nil {
				return nil, "", fmt.Errorf("构造 form-data 字段 %q 失败: %w", kv.Key, err)
			}
		}
		if err := mw.Close(); err != nil {
			return nil, "", fmt.Errorf("封装 form-data 请求体失败: %w", err)
		}
		return &buf, mw.FormDataContentType(), nil
	default:
		return nil, "", fmt.Errorf("不支持的 HTTP 请求体类型: %s", bodyType)
	}
}

func resolveFormPairs(qCfg HTTPQueryConfig, tplParams map[string]string) ([]KeyValue, error) {
	if len(qCfg.FormBody) > 0 {
		out := make([]KeyValue, 0, len(qCfg.FormBody))
		for _, kv := range qCfg.FormBody {
			if kv.Disabled {
				continue
			}
			k := strings.TrimSpace(renderTemplate(kv.Key, tplParams))
			if k == "" {
				continue
			}
			out = append(out, KeyValue{
				Key:   k,
				Value: renderTemplate(kv.Value, tplParams),
			})
		}
		return out, nil
	}
	raw := strings.TrimSpace(renderTemplate(qCfg.Body, tplParams))
	if raw == "" {
		return nil, nil
	}
	if strings.HasPrefix(raw, "{") {
		dec := json.NewDecoder(strings.NewReader(raw))
		dec.UseNumber()
		var obj map[string]any
		if err := dec.Decode(&obj); err != nil {
			return nil, fmt.Errorf("解析表单 JSON 请求体失败: %w", err)
		}
		out := make([]KeyValue, 0, len(obj))
		for k, v := range obj {
			if tk := strings.TrimSpace(k); tk != "" {
				out = append(out, KeyValue{Key: tk, Value: stringifyDynamicValue(v)})
			}
		}
		return out, nil
	}
	parsed, err := url.ParseQuery(raw)
	if err != nil {
		return nil, fmt.Errorf("解析表单请求体失败: %w", err)
	}
	out := make([]KeyValue, 0, len(parsed))
	for k, vals := range parsed {
		for _, v := range vals {
			out = append(out, KeyValue{Key: k, Value: v})
		}
	}
	return out, nil
}
