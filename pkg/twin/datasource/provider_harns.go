package datasource

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net"
	"net/http"
	"net/url"
	"strconv"
	"strings"
	"time"

	"harns-platform/pkg/twin/validation"
)

const defaultHarnsGatewayHealthPath = "/api/v1/health"

func init() {
	RegisterProvider(&HarnsGatewayProvider{})
	RegisterProvider(&HarnsCustomProvider{dsType: TypeHarnsIoT})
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
	cfg.HealthURL = strings.TrimSpace(cfg.HealthURL)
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
	if cfg.ServerURL == "" {
		issues = append(issues, validation.FieldIssue{Field: "config.serverUrl", MsgID: "validate.hg_server_url_required"})
	} else {
		u, err := url.Parse(cfg.ServerURL)
		if err != nil || (u.Scheme != "http" && u.Scheme != "https") || u.Host == "" {
			issues = append(issues, validation.FieldIssue{Field: "config.serverUrl", MsgID: "validate.hg_server_url_invalid"})
		}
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
		BaseURL:       cfg.ServerURL,
		TimeoutMs:     cfg.TimeoutMs,
		SkipTLSVerify: &cfg.SkipTLSVerify,
		Headers:       cfg.Headers,
	}
	client := BuildHTTPClient(httpCfg)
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
	res := okResult(start, fmt.Sprintf("Harns Gateway 健康检查通过 (状态码 %d)", resp.StatusCode))
	res.gatewayID = extractHarnsGatewayID(body)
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

// HarnsCustomProvider handles harnsIot custom datasource protocol.
type HarnsCustomProvider struct {
	BaseProvider
	dsType string
}

func (p *HarnsCustomProvider) Type() string { return p.dsType }

func (p *HarnsCustomProvider) ValidateAndNormalize(_ string, rawConfig json.RawMessage) (string, json.RawMessage, error) {
	if len(rawConfig) == 0 {
		return "", json.RawMessage(`{}`), nil
	}
	if !json.Valid(rawConfig) {
		return "", nil, validation.New([]validation.FieldIssue{
			{Field: "config", MsgID: "validate.datasource_config_invalid"},
		})
	}
	return "", rawConfig, nil
}

func (p *HarnsCustomProvider) TestConnection(ctx context.Context, _ string, rawConfig json.RawMessage) TestResult {
	start := time.Now()
	var cfg HarnsCustomConfig
	if err := json.Unmarshal(rawConfig, &cfg); err != nil {
		return failResult(start, start, fmt.Sprintf("%s 配置解析失败: %v", p.dsType, err))
	}
	if base := strings.TrimSpace(cfg.BaseURL); base != "" {
		httpProvider := &HTTPProvider{}
		return httpProvider.TestConnection(ctx, "", rawConfig)
	}
	if ep := strings.TrimSpace(cfg.Endpoint); ep != "" {
		if strings.HasPrefix(ep, "http://") || strings.HasPrefix(ep, "https://") {
			headers := map[string]string{}
			if cfg.Token != "" {
				headers["Authorization"] = "Bearer " + cfg.Token
			}
			httpRaw, _ := json.Marshal(HTTPConfig{BaseURL: ep, Headers: headers})
			httpProvider := &HTTPProvider{}
			return httpProvider.TestConnection(ctx, "", httpRaw)
		}
		if err := dialTCP(ctx, ep); err != nil {
			return failResult(start, start, fmt.Sprintf("%s 端点不可达 (%s): %v", p.dsType, ep, err))
		}
		return okResult(start, fmt.Sprintf("%s 端点可达 (%s)", p.dsType, ep))
	}
	if h := strings.TrimSpace(cfg.Host); h != "" && cfg.Port > 0 {
		addr := net.JoinHostPort(h, strconv.Itoa(cfg.Port))
		if err := dialTCP(ctx, addr); err != nil {
			return failResult(start, start, fmt.Sprintf("%s 地址不可达 (%s): %v", p.dsType, addr, err))
		}
		return okResult(start, fmt.Sprintf("%s 地址可达 (%s)", p.dsType, addr))
	}
	return okResult(start, fmt.Sprintf("%s 配置校验通过（待补充定制协议地址）", p.dsType))
}
