package datasource

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strings"
	"time"

	"harns-platform/pkg/twin/hgtoken"
	"harns-platform/pkg/twin/iottoken"
	"harns-platform/pkg/twin/validation"
)

const (
	defaultHarnsGatewayHealthPath = "/api/v1/health"
	defaultHarnsIoTHealthPath     = "/api/v1/health"
	hiotTokenCacheTTL             = 25 * time.Minute
)

func init() {
	RegisterProvider(&HarnsGatewayProvider{})
	RegisterProvider(&HarnsIoTProvider{})
}

// HarnsGatewayProvider handles validation, normalization, and health-URL polling for harnsGateway datasources.
type HarnsGatewayProvider struct {
	BaseProvider
}

func (p *HarnsGatewayProvider) Type() string { return TypeHarnsGateway }

func (p *HarnsGatewayProvider) ValidateAndNormalize(_ string, rawConfig json.RawMessage) (string, json.RawMessage, error) {
	var cfg HarnsGatewayConfig
	if err := json.Unmarshal(rawConfig, &cfg); err != nil {
		return "", nil, validation.New([]validation.FieldIssue{
			{Field: "config", MsgID: "validate.datasource_config_invalid"},
		})
	}
	cfg.ServerURL = strings.TrimSpace(cfg.ServerURL)
	cfg.GatewayID = strings.TrimSpace(cfg.GatewayID)
	cfg.Secret = strings.TrimSpace(cfg.Secret)
	cfg.HealthURL = strings.TrimSpace(cfg.HealthURL)
	cfg.TLS = NormalizeTLSClientConfig(cfg.TLS)
	if cfg.HealthURL == "" {
		cfg.HealthURL = defaultHarnsGatewayHealthPath
	}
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
	if cfg.ServerURL == "" {
		issues = append(issues, validation.FieldIssue{Field: "config.serverUrl", MsgID: "validate.hg_server_url_required"})
	} else {
		u, err := url.Parse(cfg.ServerURL)
		if err != nil || (u.Scheme != "http" && u.Scheme != "https") || u.Host == "" {
			issues = append(issues, validation.FieldIssue{Field: "config.serverUrl", MsgID: "validate.hg_server_url_invalid"})
		}
	}
	if cfg.GatewayID == "" {
		issues = append(issues, validation.FieldIssue{Field: "config.gatewayId", MsgID: "validate.hg_gateway_id_required"})
	}
	if cfg.Secret == "" {
		issues = append(issues, validation.FieldIssue{Field: "config.secret", MsgID: "validate.hg_secret_required"})
	}
	if err := validation.New(issues); err != nil {
		return "", nil, err
	}
	normalized, _ := json.Marshal(cfg)
	return "", normalized, nil
}

// ResolveHarnsGatewayURL resolves a relative path (like "/api/v1/health") or full URL against ServerURL.
func ResolveHarnsGatewayURL(serverURL, subURL string) string {
	sub := strings.TrimSpace(subURL)
	if strings.HasPrefix(sub, "http://") || strings.HasPrefix(sub, "https://") {
		return sub
	}
	base := strings.TrimRight(strings.TrimSpace(serverURL), "/")
	if sub == "" {
		return base
	}
	return base + "/" + strings.TrimLeft(sub, "/")
}

func (p *HarnsGatewayProvider) TestConnection(ctx context.Context, _ string, rawConfig json.RawMessage) TestResult {
	start := time.Now()
	var cfg HarnsGatewayConfig
	if err := json.Unmarshal(rawConfig, &cfg); err != nil {
		return failResult(start, start, fmt.Sprintf("Harns Gateway 配置解析失败: %v", err))
	}
	if strings.TrimSpace(cfg.ServerURL) == "" {
		return failResult(start, start, "Harns Gateway 必须填写 serverUrl")
	}
	healthTarget := cfg.HealthURL
	if strings.TrimSpace(healthTarget) == "" {
		healthTarget = defaultHarnsGatewayHealthPath
	}
	target := ResolveHarnsGatewayURL(cfg.ServerURL, healthTarget)

	httpCfg := HTTPConfig{
		BaseURL:   cfg.ServerURL,
		TimeoutMs: cfg.TimeoutMs,
		TLS:       cfg.TLS,
		Headers:   cfg.Headers,
	}
	client, clientErr := BuildHTTPClient(httpCfg)
	if clientErr != nil {
		return failResult(start, start, fmt.Sprintf("TLS 配置无效: %v", clientErr))
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, target, nil)
	if err != nil {
		return failResult(start, start, fmt.Sprintf("构造健康检查请求失败: %v", err))
	}
	ApplyHTTPAuth(req, httpCfg)

	resp, err := client.Do(req)
	if err != nil {
		return failResult(start, start, fmt.Sprintf("Harns Gateway 连接失败: %v", err))
	}
	defer func() { _ = resp.Body.Close() }()
	body, _ := io.ReadAll(io.LimitReader(resp.Body, 64<<10))

	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return failResult(start, start, fmt.Sprintf("Harns Gateway 健康检查异常，状态码: %d", resp.StatusCode))
	}
	gatewayID := extractHarnsGatewayID(body)
	token, err := hgtoken.Sign(cfg.GatewayID, cfg.Secret)
	if err != nil {
		return failResult(start, start, err.Error())
	}
	authTarget := ResolveHarnsGatewayURL(cfg.ServerURL, "/api/v1/gatewayMeta")
	authReq, err := http.NewRequestWithContext(ctx, http.MethodGet, authTarget, nil)
	if err != nil {
		return failResult(start, start, fmt.Sprintf("构造认证请求失败: %v", err))
	}
	ApplyHTTPAuth(authReq, httpCfg)
	authReq.Header.Set(hgtoken.HeaderName, token)
	authResp, err := client.Do(authReq)
	if err != nil {
		return failResult(start, start, fmt.Sprintf("Harns Gateway 认证请求失败: %v", err))
	}
	_, _ = io.Copy(io.Discard, io.LimitReader(authResp.Body, 16<<10))
	_ = authResp.Body.Close()
	if authResp.StatusCode < 200 || authResp.StatusCode >= 300 {
		return failResult(start, start, fmt.Sprintf("Harns Gateway 认证失败，请检查网关 ID 和密钥 (状态码 %d)", authResp.StatusCode))
	}
	res := okResult(start, fmt.Sprintf("Harns Gateway 健康检查与认证通过 (状态码 %d)", resp.StatusCode))
	res.gatewayID = gatewayID
	return res
}

// extractHarnsGatewayID parses gatewayId from a Harns Gateway health response,
// supporting both the {code,data:{gatewayId}} envelope and a flat payload.
func extractHarnsGatewayID(body []byte) string {
	if len(body) == 0 {
		return ""
	}
	var payload struct {
		GatewayID string `json:"gatewayId"`
	}
	var env struct {
		Data json.RawMessage `json:"data"`
	}
	if json.Unmarshal(body, &env) == nil && len(env.Data) > 0 {
		if json.Unmarshal(env.Data, &payload) == nil && strings.TrimSpace(payload.GatewayID) != "" {
			return strings.TrimSpace(payload.GatewayID)
		}
	}
	if json.Unmarshal(body, &payload) == nil {
		return strings.TrimSpace(payload.GatewayID)
	}
	return ""
}

// HarnsIoTProvider handles validation, normalization, authentication, and connectivity checks
// for Harns IoT Platform (cmd/platform) datasources.
type HarnsIoTProvider struct {
	BaseProvider
}

func (p *HarnsIoTProvider) Type() string { return TypeHarnsIoT }

func (p *HarnsIoTProvider) ValidateAndNormalize(_ string, rawConfig json.RawMessage) (string, json.RawMessage, error) {
	var cfg HarnsIoTConfig
	if err := json.Unmarshal(rawConfig, &cfg); err != nil {
		return "", nil, validation.New([]validation.FieldIssue{
			{Field: "config", MsgID: "validate.datasource_config_invalid"},
		})
	}
	cfg.ServerURL = strings.TrimSpace(cfg.ServerURL)
	cfg.ClientID = strings.TrimSpace(cfg.ClientID)
	cfg.ClientSecret = strings.TrimSpace(cfg.ClientSecret)
	cfg.HealthURL = strings.TrimSpace(cfg.HealthURL)
	cfg.TLS = NormalizeTLSClientConfig(cfg.TLS)
	if cfg.HealthURL == "" {
		cfg.HealthURL = defaultHarnsIoTHealthPath
	}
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
	if cfg.ServerURL == "" {
		issues = append(issues, validation.FieldIssue{Field: "config.serverUrl", MsgID: "validate.hiot_server_url_required"})
	} else {
		u, err := url.Parse(cfg.ServerURL)
		if err != nil || (u.Scheme != "http" && u.Scheme != "https") || u.Host == "" {
			issues = append(issues, validation.FieldIssue{Field: "config.serverUrl", MsgID: "validate.hiot_server_url_invalid"})
		}
	}
	if cfg.ClientID == "" {
		issues = append(issues, validation.FieldIssue{Field: "config.clientId", MsgID: "validate.hiot_client_id_required"})
	}
	if cfg.ClientSecret == "" {
		issues = append(issues, validation.FieldIssue{Field: "config.clientSecret", MsgID: "validate.hiot_client_secret_required"})
	}
	if err := validation.New(issues); err != nil {
		return "", nil, err
	}
	normalized, _ := json.Marshal(cfg)
	return "", normalized, nil
}

func (p *HarnsIoTProvider) TestConnection(ctx context.Context, _ string, rawConfig json.RawMessage) TestResult {
	start := time.Now()
	var cfg HarnsIoTConfig
	if err := json.Unmarshal(rawConfig, &cfg); err != nil {
		return failResult(start, start, fmt.Sprintf("Harns IoT 配置解析失败: %v", err))
	}
	if strings.TrimSpace(cfg.ServerURL) == "" {
		return failResult(start, start, "Harns IoT 必须填写 serverUrl")
	}
	if strings.TrimSpace(cfg.ClientID) == "" || strings.TrimSpace(cfg.ClientSecret) == "" {
		return failResult(start, start, "Harns IoT 必须填写 clientId 和 clientSecret")
	}
	healthTarget := cfg.HealthURL
	if strings.TrimSpace(healthTarget) == "" {
		healthTarget = defaultHarnsIoTHealthPath
	}
	target := ResolveHarnsGatewayURL(cfg.ServerURL, healthTarget)

	httpCfg := HTTPConfig{
		BaseURL:   cfg.ServerURL,
		TimeoutMs: cfg.TimeoutMs,
		TLS:       cfg.TLS,
		Headers:   cfg.Headers,
	}
	client, clientErr := BuildHTTPClient(httpCfg)
	if clientErr != nil {
		return failResult(start, start, fmt.Sprintf("TLS 配置无效: %v", clientErr))
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, target, nil)
	if err != nil {
		return failResult(start, start, fmt.Sprintf("构造健康检查请求失败: %v", err))
	}
	ApplyHTTPAuth(req, httpCfg)

	resp, err := client.Do(req)
	if err != nil {
		return failResult(start, start, fmt.Sprintf("Harns IoT 连接失败: %v", err))
	}
	_, _ = io.Copy(io.Discard, io.LimitReader(resp.Body, 16<<10))
	_ = resp.Body.Close()
	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return failResult(start, start, fmt.Sprintf("Harns IoT 健康检查异常，状态码: %d", resp.StatusCode))
	}

	token, err := iottoken.Sign(cfg.ClientID, cfg.ClientSecret)
	if err != nil {
		return failResult(start, start, err.Error())
	}
	authTarget := ResolveHarnsGatewayURL(cfg.ServerURL, "/api/v1/iot/openapi/me")
	authReq, err := http.NewRequestWithContext(ctx, http.MethodGet, authTarget, nil)
	if err != nil {
		return failResult(start, start, fmt.Sprintf("构造认证校验请求失败: %v", err))
	}
	ApplyHTTPAuth(authReq, httpCfg)
	authReq.Header.Set(iottoken.HeaderName, token)
	authResp, err := client.Do(authReq)
	if err != nil {
		return failResult(start, start, fmt.Sprintf("Harns IoT 认证校验失败: %v", err))
	}
	_, _ = io.Copy(io.Discard, io.LimitReader(authResp.Body, 16<<10))
	_ = authResp.Body.Close()
	if authResp.StatusCode < 200 || authResp.StatusCode >= 300 {
		return failResult(start, start, fmt.Sprintf("Harns IoT 认证失败，请检查 clientId 和 clientSecret (状态码 %d)", authResp.StatusCode))
	}
	return okResult(start, fmt.Sprintf("Harns IoT 连接与认证校验通过 (状态码 %d)", resp.StatusCode))
}

func (p *HarnsGatewayProvider) OnUpdated(_ context.Context, _, newDS *Datasource) error {
	if newDS != nil {
		EvictDatasourcePool(newDS.ID)
	}
	CloseIdleHTTPConnections()
	return nil
}

func (p *HarnsGatewayProvider) OnStatusChanged(_ context.Context, ds *Datasource, status int) error {
	if status == StatusDisabled {
		if ds != nil {
			EvictDatasourcePool(ds.ID)
		}
		CloseIdleHTTPConnections()
	}
	return nil
}

func (p *HarnsGatewayProvider) OnDeleted(_ context.Context, ds *Datasource) error {
	if ds != nil {
		EvictDatasourcePool(ds.ID)
	}
	CloseIdleHTTPConnections()
	return nil
}

func (p *HarnsIoTProvider) OnUpdated(_ context.Context, _, newDS *Datasource) error {
	if newDS != nil {
		EvictDatasourcePool(newDS.ID)
	}
	CloseIdleHTTPConnections()
	return nil
}

func (p *HarnsIoTProvider) OnStatusChanged(_ context.Context, ds *Datasource, status int) error {
	if status == StatusDisabled {
		if ds != nil {
			EvictDatasourcePool(ds.ID)
		}
		CloseIdleHTTPConnections()
	}
	return nil
}

func (p *HarnsIoTProvider) OnDeleted(_ context.Context, ds *Datasource) error {
	if ds != nil {
		EvictDatasourcePool(ds.ID)
	}
	CloseIdleHTTPConnections()
	return nil
}
