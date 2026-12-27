package datasource

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strings"
	"sync"
	"time"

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

// HarnsIoTProvider handles validation, normalization, authentication, and connectivity checks
// for Harns IoT Platform (cmd/platform) datasources.
type HarnsIoTProvider struct {
	BaseProvider
}

func (p *HarnsIoTProvider) Type() string { return TypeHarnsIoT }

func hasAuthorizationHeader(headers map[string]string) bool {
	for k, v := range headers {
		if strings.EqualFold(strings.TrimSpace(k), "Authorization") && strings.TrimSpace(v) != "" {
			return true
		}
	}
	return false
}

func (p *HarnsIoTProvider) ValidateAndNormalize(_ string, rawConfig json.RawMessage) (string, json.RawMessage, error) {
	var cfg HarnsIoTConfig
	if err := json.Unmarshal(rawConfig, &cfg); err != nil {
		return "", nil, validation.New([]validation.FieldIssue{
			{Field: "config", MsgID: "validate.datasource_config_invalid"},
		})
	}
	cfg.ServerURL = strings.TrimSpace(cfg.ServerURL)
	cfg.Username = strings.TrimSpace(cfg.Username)
	cfg.Token = strings.TrimSpace(cfg.Token)
	cfg.HealthURL = strings.TrimSpace(cfg.HealthURL)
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
	if cfg.ServerURL == "" {
		issues = append(issues, validation.FieldIssue{Field: "config.serverUrl", MsgID: "validate.hiot_server_url_required"})
	} else {
		u, err := url.Parse(cfg.ServerURL)
		if err != nil || (u.Scheme != "http" && u.Scheme != "https") || u.Host == "" {
			issues = append(issues, validation.FieldIssue{Field: "config.serverUrl", MsgID: "validate.hiot_server_url_invalid"})
		}
	}
	hasToken := cfg.Token != "" || hasAuthorizationHeader(cfg.Headers)
	hasCredentials := cfg.Username != "" && cfg.Password != ""
	if !hasToken && !hasCredentials {
		issues = append(issues, validation.FieldIssue{Field: "config.username", MsgID: "validate.hiot_auth_required"})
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
	healthTarget := cfg.HealthURL
	if strings.TrimSpace(healthTarget) == "" {
		healthTarget = defaultHarnsIoTHealthPath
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
		return failResult(start, start, fmt.Sprintf("Harns IoT 连接失败: %v", err))
	}
	_, _ = io.Copy(io.Discard, io.LimitReader(resp.Body, 16<<10))
	_ = resp.Body.Close()
	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return failResult(start, start, fmt.Sprintf("Harns IoT 健康检查异常，状态码: %d", resp.StatusCode))
	}

	// Verify platform authentication (login or bearer token).
	if err := verifyHarnsIoTAuth(ctx, client, httpCfg, cfg); err != nil {
		return failResult(start, start, err.Error())
	}
	return okResult(start, fmt.Sprintf("Harns IoT 连接与认证校验通过 (状态码 %d)", resp.StatusCode))
}

type hiotTokenCacheEntry struct {
	token     string
	expiresAt time.Time
}

var (
	hiotTokenMu    sync.Mutex
	hiotTokenCache = make(map[string]hiotTokenCacheEntry)
)

func hiotTokenCacheKey(cfg HarnsIoTConfig) string {
	base := strings.TrimRight(strings.TrimSpace(cfg.ServerURL), "/")
	user := strings.TrimSpace(cfg.Username)
	if base == "" || user == "" || cfg.Password == "" {
		return ""
	}
	return base + "|" + user + "|" + cfg.Password
}

// InvalidateHarnsIoTToken drops any cached login token for cfg so the next call re-authenticates.
func InvalidateHarnsIoTToken(cfg HarnsIoTConfig) {
	key := hiotTokenCacheKey(cfg)
	if key == "" {
		return
	}
	hiotTokenMu.Lock()
	delete(hiotTokenCache, key)
	hiotTokenMu.Unlock()
}

// ObtainHarnsIoTToken returns a Bearer JWT for calling Harns IoT Platform APIs.
// Static cfg.Token takes precedence; otherwise it logs in via POST /api/v1/auth/login and caches the JWT.
func ObtainHarnsIoTToken(ctx context.Context, cfg HarnsIoTConfig) (string, error) {
	if tok := strings.TrimSpace(cfg.Token); tok != "" {
		if strings.HasPrefix(strings.ToLower(tok), "bearer ") {
			return strings.TrimSpace(tok[7:]), nil
		}
		return tok, nil
	}
	if hasAuthorizationHeader(cfg.Headers) {
		return "", nil
	}
	user := strings.TrimSpace(cfg.Username)
	if user == "" || cfg.Password == "" {
		return "", fmt.Errorf("Harns IoT 未配置认证凭据（账号密码或 Token）")
	}

	key := hiotTokenCacheKey(cfg)
	now := time.Now()
	if key != "" {
		hiotTokenMu.Lock()
		entry, ok := hiotTokenCache[key]
		hiotTokenMu.Unlock()
		if ok && now.Before(entry.expiresAt) {
			return entry.token, nil
		}
	}

	httpCfg := HTTPConfig{
		BaseURL:       cfg.ServerURL,
		TimeoutMs:     cfg.TimeoutMs,
		SkipTLSVerify: &cfg.SkipTLSVerify,
		Headers:       cfg.Headers,
	}
	client := BuildHTTPClient(httpCfg)
	loginURL := ResolveHarnsGatewayURL(cfg.ServerURL, "/api/v1/auth/login")
	payloadBytes, _ := json.Marshal(map[string]string{
		"username": user,
		"password": cfg.Password,
	})
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, loginURL, bytes.NewReader(payloadBytes))
	if err != nil {
		return "", fmt.Errorf("构造 Harns IoT 登录请求失败: %w", err)
	}
	ApplyHTTPAuth(req, httpCfg)
	req.Header.Set("Content-Type", "application/json")

	resp, err := client.Do(req)
	if err != nil {
		return "", fmt.Errorf("Harns IoT 登录请求失败: %w", err)
	}
	defer func() { _ = resp.Body.Close() }()
	body, _ := io.ReadAll(io.LimitReader(resp.Body, 64<<10))

	var env struct {
		Code    int    `json:"code"`
		Message string `json:"message"`
		Data    struct {
			Token string `json:"token"`
		} `json:"data"`
	}
	_ = json.Unmarshal(body, &env)
	if resp.StatusCode < 200 || resp.StatusCode >= 300 || (env.Code != 0 && env.Code != 200) {
		msg := strings.TrimSpace(env.Message)
		if msg == "" {
			msg = fmt.Sprintf("HTTP %d", resp.StatusCode)
		}
		return "", fmt.Errorf("Harns IoT 登录认证失败: %s", msg)
	}
	token := strings.TrimSpace(env.Data.Token)
	if token == "" {
		return "", fmt.Errorf("Harns IoT 登录响应未返回有效 token")
	}

	if key != "" {
		hiotTokenMu.Lock()
		hiotTokenCache[key] = hiotTokenCacheEntry{
			token:     token,
			expiresAt: now.Add(hiotTokenCacheTTL),
		}
		hiotTokenMu.Unlock()
	}
	return token, nil
}

func verifyHarnsIoTAuth(ctx context.Context, client *http.Client, httpCfg HTTPConfig, cfg HarnsIoTConfig) error {
	for attempt := 0; attempt < 2; attempt++ {
		token, err := ObtainHarnsIoTToken(ctx, cfg)
		if err != nil {
			return err
		}
		indexURL := ResolveHarnsGatewayURL(cfg.ServerURL, "/api/v1/auth/index")
		req, err := http.NewRequestWithContext(ctx, http.MethodGet, indexURL, nil)
		if err != nil {
			return fmt.Errorf("构造认证校验请求失败: %w", err)
		}
		ApplyHTTPAuth(req, httpCfg)
		if token != "" {
			req.Header.Set("Authorization", "Bearer "+token)
		}
		resp, err := client.Do(req)
		if err != nil {
			return fmt.Errorf("Harns IoT 认证校验失败: %w", err)
		}
		body, _ := io.ReadAll(io.LimitReader(resp.Body, 32<<10))
		_ = resp.Body.Close()

		if resp.StatusCode == http.StatusUnauthorized && attempt == 0 && strings.TrimSpace(cfg.Token) == "" {
			InvalidateHarnsIoTToken(cfg)
			continue
		}
		var env struct {
			Code    int    `json:"code"`
			Message string `json:"message"`
		}
		_ = json.Unmarshal(body, &env)
		if resp.StatusCode < 200 || resp.StatusCode >= 300 || (env.Code != 0 && env.Code != 200) {
			msg := strings.TrimSpace(env.Message)
			if msg == "" {
				msg = fmt.Sprintf("HTTP %d", resp.StatusCode)
			}
			return fmt.Errorf("Harns IoT 认证未通过: %s", msg)
		}
		return nil
	}
	return fmt.Errorf("Harns IoT 认证校验失败")
}
