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

	mqtt "github.com/eclipse/paho.mqtt.golang"
	"github.com/oklog/ulid/v2"

	"harns-platform/pkg/twin/validation"
)

func init() {
	RegisterProvider(&MQTTProvider{})
}

// MQTTProvider handles validation, normalization, isolated protocol connectivity checks,
// and multiplexed client eviction for MQTT datasources.
type MQTTProvider struct {
	BaseProvider
}

func (p *MQTTProvider) Type() string { return TypeMQTT }

func (p *MQTTProvider) ValidateAndNormalize(_ string, rawConfig json.RawMessage) (string, json.RawMessage, error) {
	var cfg MQTTConfig
	if err := json.Unmarshal(rawConfig, &cfg); err != nil {
		return "", nil, validation.New([]validation.FieldIssue{
			{Field: "config", MsgID: "validate.datasource_config_invalid"},
		})
	}
	cfg.BrokerURL = strings.TrimSpace(cfg.BrokerURL)
	cfg.ClientID = strings.TrimSpace(cfg.ClientID)
	cfg.Username = strings.TrimSpace(cfg.Username)
	cfg.TLS = NormalizeTLSClientConfig(cfg.TLS)
	if cfg.KeepAliveSec <= 0 {
		cfg.KeepAliveSec = DefaultMQTTKeepAliveSec
	}
	if cfg.QoS < 0 || cfg.QoS > 2 {
		cfg.QoS = 0
	}
	issues := make([]validation.FieldIssue, 0)
	issues = append(issues, ValidateTLSClientConfig(cfg.TLS)...)
	if cfg.BrokerURL == "" {
		issues = append(issues, validation.FieldIssue{Field: "config.brokerUrl", MsgID: "validate.mqtt_broker_required"})
	}
	if err := validation.New(issues); err != nil {
		return "", nil, err
	}
	normalizedURL, _, err := NormalizeMQTTBrokerURL(cfg.BrokerURL)
	if err != nil {
		return "", nil, validation.New([]validation.FieldIssue{
			{Field: "config.brokerUrl", MsgID: "validate.mqtt_broker_invalid"},
		})
	}
	cfg.BrokerURL = normalizedURL
	normalized, _ := json.Marshal(cfg)
	return "", normalized, nil
}

// TestConnection performs an isolated MQTT v3.1.1 CONNECT/CONNACK handshake using an ephemeral
// probe ClientID so that testing never kicks or collides with an active multiplexed datasource client.
func (p *MQTTProvider) TestConnection(ctx context.Context, _ string, rawConfig json.RawMessage) TestResult {
	start := time.Now()
	var cfg MQTTConfig
	if err := json.Unmarshal(rawConfig, &cfg); err != nil {
		return failResult(start, start, fmt.Sprintf("MQTT 配置解析失败: %v", err))
	}
	brokerAddr, err := ProbeMQTTConnection(ctx, cfg)
	if err != nil {
		return failResult(start, start, err.Error())
	}
	return okResult(start, fmt.Sprintf("MQTT 握手认证成功 (%s)", brokerAddr))
}

func (p *MQTTProvider) OnUpdated(_ context.Context, _, newDS *Datasource) error {
	if newDS != nil {
		EvictDatasourcePool(newDS.ID)
	}
	return nil
}

func (p *MQTTProvider) OnStatusChanged(_ context.Context, ds *Datasource, status int) error {
	if ds != nil && status == StatusDisabled {
		EvictDatasourcePool(ds.ID)
	}
	return nil
}

func (p *MQTTProvider) OnDeleted(_ context.Context, ds *Datasource) error {
	if ds != nil {
		EvictDatasourcePool(ds.ID)
	}
	return nil
}

// NormalizeMQTTBrokerURL normalizes tcp/mqtt/ssl/tls/mqtts/ws/wss broker URLs into paho-compatible form
// with explicit port numbers.
func NormalizeMQTTBrokerURL(rawURL string) (string, bool, error) {
	trimmed := strings.TrimSpace(rawURL)
	if trimmed == "" {
		return "", false, fmt.Errorf("MQTT brokerUrl 不能为空")
	}
	u, err := url.Parse(trimmed)
	if err != nil || u.Host == "" {
		return "", false, fmt.Errorf("MQTT brokerUrl 格式无效，例如 tcp://127.0.0.1:1883")
	}

	var (
		scheme      string
		defaultPort string
		isTLS       bool
	)
	switch strings.ToLower(u.Scheme) {
	case "tcp", "mqtt":
		scheme = "tcp"
		defaultPort = "1883"
	case "ssl", "tls", "mqtts":
		scheme = "ssl"
		defaultPort = "8883"
		isTLS = true
	case "ws":
		scheme = "ws"
		defaultPort = "8083"
	case "wss":
		scheme = "wss"
		defaultPort = "8084"
		isTLS = true
	default:
		return "", false, fmt.Errorf("不支持的 MQTT 协议前缀: %s", u.Scheme)
	}

	host := u.Host
	if _, _, err := net.SplitHostPort(host); err != nil {
		if strings.TrimSpace(u.Hostname()) == "" {
			return "", false, fmt.Errorf("MQTT brokerUrl 主机名无效")
		}
		host = net.JoinHostPort(u.Hostname(), defaultPort)
	} else if strings.TrimSpace(u.Hostname()) == "" {
		return "", false, fmt.Errorf("MQTT brokerUrl 主机名无效")
	}

	out := &url.URL{
		Scheme:   scheme,
		Host:     host,
		Path:     u.Path,
		RawQuery: u.RawQuery,
	}
	if (scheme == "ws" || scheme == "wss") && out.Path == "" {
		out.Path = "/mqtt"
	}
	return out.String(), isTLS, nil
}

// BuildMQTTTLSConfig builds a *tls.Config for SSL/WSS MQTT brokers from the unified TLS config.
func BuildMQTTTLSConfig(cfg MQTTConfig) (*tls.Config, error) {
	return BuildTLSConfig(cfg.EffectiveTLSClientConfig())
}

// ProbeMQTTConnection performs an isolated, short-lived MQTT CONNECT/CONNACK check with a unique ephemeral ClientID.
func ProbeMQTTConnection(ctx context.Context, cfg MQTTConfig) (string, error) {
	brokerURL, isTLS, err := NormalizeMQTTBrokerURL(cfg.BrokerURL)
	if err != nil {
		return "", err
	}

	timeout := DefaultMQTTConnectTimeout
	if deadline, ok := ctx.Deadline(); ok {
		if rem := time.Until(deadline); rem > 0 && rem < timeout {
			timeout = rem
		}
	}

	opts := mqtt.NewClientOptions()
	opts.AddBroker(brokerURL)
	opts.SetClientID("twin-mqtt-probe-" + strings.ToLower(ulid.Make().String()))
	opts.SetUsername(strings.TrimSpace(cfg.Username))
	opts.SetPassword(cfg.Password)
	opts.SetCleanSession(true)
	opts.SetAutoReconnect(false)
	opts.SetConnectRetry(false)
	opts.SetConnectTimeout(timeout)
	opts.SetWriteTimeout(timeout)
	opts.SetKeepAlive(time.Duration(DefaultMQTTKeepAliveSec) * time.Second)
	if isTLS {
		tlsCfg, tlsErr := BuildMQTTTLSConfig(cfg)
		if tlsErr != nil {
			return "", fmt.Errorf("MQTT TLS 配置无效: %w", tlsErr)
		}
		opts.SetTLSConfig(tlsCfg)
	}

	client := mqtt.NewClient(opts)
	token := client.Connect()
	select {
	case <-token.Done():
		if err := token.Error(); err != nil {
			return "", fmt.Errorf("MQTT Broker 连接/认证失败 (%s): %w", brokerURL, err)
		}
		client.Disconnect(50)
		return brokerURL, nil
	case <-ctx.Done():
		client.Disconnect(50)
		return "", fmt.Errorf("MQTT Broker 连接超时 (%s): %w", brokerURL, ctx.Err())
	}
}
