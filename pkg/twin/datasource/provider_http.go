package datasource

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"net/url"
	"strings"
	"time"

	"harns-platform/pkg/twin/validation"
)

func init() {
	RegisterProvider(&HTTPProvider{})
}

// HTTPProvider handles validation, normalization, and connectivity checks for HTTP datasources.
type HTTPProvider struct {
	BaseProvider
}

func (p *HTTPProvider) Type() string { return TypeHTTP }

func (p *HTTPProvider) ValidateAndNormalize(_ string, rawConfig json.RawMessage) (string, json.RawMessage, error) {
	var cfg HTTPConfig
	if err := json.Unmarshal(rawConfig, &cfg); err != nil {
		return "", nil, validation.New([]validation.FieldIssue{
			{Field: "config", MsgID: "validate.datasource_config_invalid"},
		})
	}
	cfg.BaseURL = strings.TrimSpace(cfg.BaseURL)
	cfg.HealthPath = strings.TrimSpace(cfg.HealthPath)
	cfg.TLS = NormalizeTLSClientConfig(cfg.TLS)
	if cfg.TimeoutMs <= 0 {
		cfg.TimeoutMs = 10000
	}
	if len(cfg.Headers) > 0 {
		cleaned := make(map[string]string, len(cfg.Headers))
		for k, v := range cfg.Headers {
			if tk := strings.TrimSpace(k); tk != "" {
				cleaned[tk] = v
			}
		}
		cfg.Headers = cleaned
	}

	issues := make([]validation.FieldIssue, 0)
	issues = append(issues, ValidateTLSClientConfig(cfg.TLS)...)
	if cfg.BaseURL == "" {
		issues = append(issues, validation.FieldIssue{Field: "config.baseUrl", MsgID: "validate.http_base_url_required"})
	} else {
		u, err := url.Parse(cfg.BaseURL)
		if err != nil || (u.Scheme != "http" && u.Scheme != "https") || u.Host == "" {
			issues = append(issues, validation.FieldIssue{Field: "config.baseUrl", MsgID: "validate.http_base_url_invalid"})
		}
	}
	if err := validation.New(issues); err != nil {
		return "", nil, err
	}
	normalized, _ := json.Marshal(cfg)
	return "", normalized, nil
}

func (p *HTTPProvider) TestConnection(ctx context.Context, _ string, rawConfig json.RawMessage) TestResult {
	start := time.Now()
	var cfg HTTPConfig
	if err := json.Unmarshal(rawConfig, &cfg); err != nil {
		return failResult(start, start, fmt.Sprintf("HTTP 配置解析失败: %v", err))
	}
	base := strings.TrimSpace(cfg.BaseURL)
	if base == "" {
		return failResult(start, start, "HTTP 数据源必须填写 baseUrl")
	}
	u, err := url.Parse(base)
	if err != nil || (u.Scheme != "http" && u.Scheme != "https") || u.Host == "" {
		return failResult(start, start, "baseUrl 格式无效，必须以 http:// 或 https:// 开头")
	}

	target := base
	if hp := strings.TrimSpace(cfg.HealthPath); hp != "" {
		if strings.HasPrefix(hp, "http://") || strings.HasPrefix(hp, "https://") {
			target = hp
		} else {
			target = strings.TrimRight(base, "/") + "/" + strings.TrimLeft(hp, "/")
		}
	}

	client, clientErr := BuildHTTPClient(cfg)
	if clientErr != nil {
		return failResult(start, start, fmt.Sprintf("HTTP TLS 配置无效: %v", clientErr))
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodHead, target, nil)
	if err != nil {
		return failResult(start, start, fmt.Sprintf("构造 HTTP 请求失败: %v", err))
	}
	ApplyHTTPAuth(req, cfg)

	resp, err := client.Do(req)
	if err != nil {
		return failResult(start, start, fmt.Sprintf("HTTP 连接失败: %v", err))
	}
	_ = resp.Body.Close()

	if resp.StatusCode == http.StatusMethodNotAllowed || resp.StatusCode == http.StatusNotImplemented {
		req2, err2 := http.NewRequestWithContext(ctx, http.MethodGet, target, nil)
		if err2 != nil {
			return failResult(start, start, fmt.Sprintf("构造 HTTP GET 请求失败: %v", err2))
		}
		ApplyHTTPAuth(req2, cfg)
		resp, err = client.Do(req2)
		if err != nil {
			return failResult(start, start, fmt.Sprintf("HTTP 连接失败: %v", err))
		}
		_ = resp.Body.Close()
	}

	if resp.StatusCode >= 500 {
		return failResult(start, start, fmt.Sprintf("HTTP 服务端异常，状态码: %d", resp.StatusCode))
	}
	return okResult(start, fmt.Sprintf("HTTP 连接成功 (状态码 %d)", resp.StatusCode))
}

func (p *HTTPProvider) OnUpdated(_ context.Context, _, newDS *Datasource) error {
	if newDS != nil {
		EvictDatasourcePool(newDS.ID)
	}
	CloseIdleHTTPConnections()
	return nil
}

func (p *HTTPProvider) OnStatusChanged(_ context.Context, ds *Datasource, status int) error {
	if status == StatusDisabled {
		if ds != nil {
			EvictDatasourcePool(ds.ID)
		}
		CloseIdleHTTPConnections()
	}
	return nil
}

func (p *HTTPProvider) OnDeleted(_ context.Context, ds *Datasource) error {
	if ds != nil {
		EvictDatasourcePool(ds.ID)
	}
	CloseIdleHTTPConnections()
	return nil
}

// httpClientTimeout clamps datasource HTTP client timeout.
func httpClientTimeout(cfg HTTPConfig) time.Duration {
	timeout := DefaultHTTPRequestTimeout
	if cfg.TimeoutMs > 0 {
		timeout = time.Duration(cfg.TimeoutMs) * time.Millisecond
		if timeout > 60*time.Second {
			timeout = 60 * time.Second
		}
	}
	return timeout
}

// BuildHTTPClient builds an HTTP client honoring timeout and TLS settings in HTTPConfig.
// When custom TLS material is configured a dedicated transport is created/built; otherwise
// the process-wide pooled transport is shared.
func BuildHTTPClient(cfg HTTPConfig) (*http.Client, error) {
	return BuildHTTPClientForDatasource("", cfg)
}

// BuildHTTPClientForDatasource builds a client whose custom TLS transport is cached per datasourceID.
func BuildHTTPClientForDatasource(datasourceID string, cfg HTTPConfig) (*http.Client, error) {
	tr, err := defaultPoolMgr.GetOrCreateHTTPTransport(datasourceID, cfg)
	if err != nil {
		return nil, err
	}
	return &http.Client{Timeout: httpClientTimeout(cfg), Transport: tr}, nil
}

type datasourceIDContextKey struct{}

// WithDatasourceID attaches the datasource ID for per-datasource HTTP transport reuse.
func WithDatasourceID(ctx context.Context, id string) context.Context {
	if strings.TrimSpace(id) == "" {
		return ctx
	}
	return context.WithValue(ctx, datasourceIDContextKey{}, strings.TrimSpace(id))
}

// DatasourceIDFromContext returns the datasource ID attached to ctx (if any).
func DatasourceIDFromContext(ctx context.Context) string {
	if ctx == nil {
		return ""
	}
	id, _ := ctx.Value(datasourceIDContextKey{}).(string)
	return id
}

// BuildHTTPClientForContext builds an HTTP client using the datasource ID carried by ctx.
func BuildHTTPClientForContext(ctx context.Context, cfg HTTPConfig) (*http.Client, error) {
	return BuildHTTPClientForDatasource(DatasourceIDFromContext(ctx), cfg)
}

// ApplyHTTPAuth attaches configured headers (including any auth headers) to an outgoing HTTP request.
func ApplyHTTPAuth(req *http.Request, cfg HTTPConfig) {
	for k, v := range cfg.Headers {
		if strings.TrimSpace(k) != "" {
			req.Header.Set(k, v)
		}
	}
}
