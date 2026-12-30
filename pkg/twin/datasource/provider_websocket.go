package datasource

import (
	"context"
	"crypto/tls"
	"encoding/json"
	"fmt"
	"net"
	"net/url"
	"strings"
	"time"

	"harns-platform/pkg/twin/validation"
)

func init() {
	RegisterProvider(&WebSocketProvider{})
}

// WebSocketProvider handles validation, normalization, and reachability checks for WebSocket datasources.
type WebSocketProvider struct {
	BaseProvider
}

func (p *WebSocketProvider) Type() string { return TypeWebSocket }

func (p *WebSocketProvider) ValidateAndNormalize(_ string, rawConfig json.RawMessage) (string, json.RawMessage, error) {
	var cfg WebSocketConfig
	if err := json.Unmarshal(rawConfig, &cfg); err != nil {
		return "", nil, validation.New([]validation.FieldIssue{
			{Field: "config", MsgID: "validate.datasource_config_invalid"},
		})
	}
	cfg.URL = strings.TrimSpace(cfg.URL)
	cfg.TLS = NormalizeTLSClientConfig(cfg.TLS)
	if cfg.HeartbeatIntervalMs <= 0 {
		cfg.HeartbeatIntervalMs = 30000
	}
	if cfg.ReconnectIntervalMs <= 0 {
		cfg.ReconnectIntervalMs = 5000
	}
	issues := make([]validation.FieldIssue, 0)
	issues = append(issues, ValidateTLSClientConfig(cfg.TLS)...)
	if cfg.URL == "" {
		issues = append(issues, validation.FieldIssue{Field: "config.url", MsgID: "validate.ws_url_required"})
	}
	if err := validation.New(issues); err != nil {
		return "", nil, err
	}
	u, err := url.Parse(cfg.URL)
	if err != nil || (u.Scheme != "ws" && u.Scheme != "wss") || u.Host == "" {
		return "", nil, validation.New([]validation.FieldIssue{
			{Field: "config.url", MsgID: "validate.ws_url_invalid"},
		})
	}
	normalized, _ := json.Marshal(cfg)
	return "", normalized, nil
}

func (p *WebSocketProvider) TestConnection(ctx context.Context, _ string, rawConfig json.RawMessage) TestResult {
	start := time.Now()
	var cfg WebSocketConfig
	if err := json.Unmarshal(rawConfig, &cfg); err != nil {
		return failResult(start, start, fmt.Sprintf("WebSocket 配置解析失败: %v", err))
	}
	rawURL := strings.TrimSpace(cfg.URL)
	if rawURL == "" {
		return failResult(start, start, "WebSocket url 不能为空")
	}
	u, err := url.Parse(rawURL)
	if err != nil || (u.Scheme != "ws" && u.Scheme != "wss") || u.Host == "" {
		return failResult(start, start, "WebSocket url 必须以 ws:// 或 wss:// 开头")
	}
	addr := u.Host
	if _, _, err := net.SplitHostPort(addr); err != nil {
		if u.Scheme == "wss" {
			addr = net.JoinHostPort(addr, "443")
		} else {
			addr = net.JoinHostPort(addr, "80")
		}
	}
	if u.Scheme == "wss" {
		tlsCfg, tlsErr := BuildTLSConfig(cfg.EffectiveTLSClientConfig())
		if tlsErr != nil {
			return failResult(start, start, fmt.Sprintf("WebSocket TLS 配置无效: %v", tlsErr))
		}
		dialer := &net.Dialer{Timeout: 5 * time.Second}
		conn, dialErr := tls.DialWithDialer(dialer, "tcp", addr, tlsCfg)
		if dialErr != nil {
			return failResult(start, start, fmt.Sprintf("WebSocket TLS 连接失败 (%s): %v", addr, dialErr))
		}
		_ = conn.Close()
		return okResult(start, fmt.Sprintf("WebSocket TLS 端点可达 (%s)", addr))
	}
	if err := dialTCP(ctx, addr); err != nil {
		return failResult(start, start, fmt.Sprintf("WebSocket 服务不可达 (%s): %v", addr, err))
	}
	return okResult(start, fmt.Sprintf("WebSocket 端点可达 (%s)", addr))
}
