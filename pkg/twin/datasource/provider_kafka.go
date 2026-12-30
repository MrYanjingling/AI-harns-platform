package datasource

import (
	"context"
	"crypto/tls"
	"encoding/json"
	"fmt"
	"net"
	"strings"
	"time"

	"github.com/oklog/ulid/v2"
	"github.com/segmentio/kafka-go"
	"github.com/segmentio/kafka-go/sasl"
	"github.com/segmentio/kafka-go/sasl/plain"
	"github.com/segmentio/kafka-go/sasl/scram"

	"harns-platform/pkg/twin/validation"
)

func init() {
	RegisterProvider(&KafkaProvider{})
}

// KafkaProvider handles validation, normalization, isolated protocol metadata checks,
// and multiplexed client eviction for Kafka datasources.
type KafkaProvider struct {
	BaseProvider
}

func (p *KafkaProvider) Type() string { return TypeKafka }

func (p *KafkaProvider) ValidateAndNormalize(_ string, rawConfig json.RawMessage) (string, json.RawMessage, error) {
	var cfg KafkaConfig
	if err := json.Unmarshal(rawConfig, &cfg); err != nil {
		return "", nil, validation.New([]validation.FieldIssue{
			{Field: "config", MsgID: "validate.datasource_config_invalid"},
		})
	}

	brokers, err := NormalizeKafkaBrokers(cfg.Brokers)
	if err != nil || len(brokers) == 0 {
		return "", nil, validation.New([]validation.FieldIssue{
			{Field: "config.brokers", MsgID: "validate.kafka_brokers_required"},
		})
	}
	cfg.Brokers = brokers
	cfg.ClientID = strings.TrimSpace(cfg.ClientID)
	cfg.GroupID = strings.TrimSpace(cfg.GroupID)
	cfg.Username = strings.TrimSpace(cfg.Username)
	cfg.TLS = NormalizeTLSClientConfig(cfg.TLS)

	issues := make([]validation.FieldIssue, 0)
	issues = append(issues, ValidateTLSClientConfig(cfg.TLS)...)
	mech, ok := NormalizeKafkaSASLMechanism(cfg.SASLMechanism, cfg.Username, cfg.Password)
	if !ok {
		issues = append(issues, validation.FieldIssue{
			Field: "config.saslMechanism", MsgID: "validate.kafka_sasl_invalid",
		})
	}
	if err := validation.New(issues); err != nil {
		return "", nil, err
	}
	cfg.SASLMechanism = mech

	normalized, _ := json.Marshal(cfg)
	return "", normalized, nil
}

// TestConnection performs an isolated Kafka wire-protocol Metadata handshake (including SASL/TLS auth)
// using an ephemeral probe ClientID without joining any Consumer Group.
func (p *KafkaProvider) TestConnection(ctx context.Context, _ string, rawConfig json.RawMessage) TestResult {
	start := time.Now()
	var cfg KafkaConfig
	if err := json.Unmarshal(rawConfig, &cfg); err != nil {
		return failResult(start, start, fmt.Sprintf("Kafka 配置解析失败: %v", err))
	}
	addr, brokerCount, err := ProbeKafkaConnection(ctx, cfg)
	if err != nil {
		return failResult(start, start, err.Error())
	}
	return okResult(start, fmt.Sprintf("Kafka 集群协议握手成功 (%s, %d 个节点)", addr, brokerCount))
}

func (p *KafkaProvider) OnUpdated(_ context.Context, _, newDS *Datasource) error {
	if newDS != nil {
		EvictDatasourcePool(newDS.ID)
	}
	return nil
}

func (p *KafkaProvider) OnStatusChanged(_ context.Context, ds *Datasource, status int) error {
	if ds != nil && status == StatusDisabled {
		EvictDatasourcePool(ds.ID)
	}
	return nil
}

func (p *KafkaProvider) OnDeleted(_ context.Context, ds *Datasource) error {
	if ds != nil {
		EvictDatasourcePool(ds.ID)
	}
	return nil
}

// NormalizeKafkaBrokers normalizes a slice of Kafka broker addresses into deduplicated host:port entries.
func NormalizeKafkaBrokers(rawBrokers []string) ([]string, error) {
	seen := make(map[string]struct{}, len(rawBrokers))
	out := make([]string, 0, len(rawBrokers))
	for _, entry := range rawBrokers {
		replaced := strings.ReplaceAll(entry, ";", ",")
		for _, part := range strings.Split(replaced, ",") {
			addr := strings.TrimSpace(part)
			addr = strings.TrimPrefix(addr, "kafka://")
			addr = strings.TrimPrefix(addr, "tcp://")
			addr = strings.TrimSpace(addr)
			if addr == "" {
				continue
			}
			if _, _, err := net.SplitHostPort(addr); err != nil {
				addr = net.JoinHostPort(addr, "9092")
			}
			host, port, err := net.SplitHostPort(addr)
			if err != nil || strings.TrimSpace(host) == "" || strings.TrimSpace(port) == "" {
				return nil, fmt.Errorf("Kafka Broker 地址格式无效: %q", part)
			}
			if _, exists := seen[addr]; !exists {
				seen[addr] = struct{}{}
				out = append(out, addr)
			}
		}
	}
	if len(out) == 0 {
		return nil, fmt.Errorf("Kafka brokers 不能为空")
	}
	return out, nil
}

// NormalizeKafkaSASLMechanism normalizes and validates the SASL mechanism name.
func NormalizeKafkaSASLMechanism(rawMech, username, password string) (string, bool) {
	mech := strings.ToLower(strings.TrimSpace(rawMech))
	if mech == "" {
		if strings.TrimSpace(username) != "" || password != "" {
			return KafkaSASLPlain, true
		}
		return KafkaSASLNone, true
	}
	switch mech {
	case KafkaSASLNone, KafkaSASLPlain, KafkaSASLScramSHA256, KafkaSASLScramSHA512:
		return mech, true
	default:
		return "", false
	}
}

// BuildKafkaSASL constructs a segmentio/kafka-go sasl.Mechanism from KafkaConfig.
func BuildKafkaSASL(cfg KafkaConfig) (sasl.Mechanism, error) {
	mech, ok := NormalizeKafkaSASLMechanism(cfg.SASLMechanism, cfg.Username, cfg.Password)
	if !ok {
		return nil, fmt.Errorf("不支持的 Kafka SASL 认证机制: %q", cfg.SASLMechanism)
	}
	switch mech {
	case KafkaSASLNone:
		return nil, nil
	case KafkaSASLPlain:
		return plain.Mechanism{
			Username: strings.TrimSpace(cfg.Username),
			Password: cfg.Password,
		}, nil
	case KafkaSASLScramSHA256:
		return scram.Mechanism(scram.SHA256, strings.TrimSpace(cfg.Username), cfg.Password)
	case KafkaSASLScramSHA512:
		return scram.Mechanism(scram.SHA512, strings.TrimSpace(cfg.Username), cfg.Password)
	default:
		return nil, fmt.Errorf("不支持的 Kafka SASL 认证机制: %q", mech)
	}
}

// BuildKafkaTLSConfig builds an optional *tls.Config for Kafka connections.
func BuildKafkaTLSConfig(cfg KafkaConfig) (*tls.Config, error) {
	if !cfg.TLSEnabled() {
		return nil, nil
	}
	return BuildTLSConfig(cfg.TLS)
}

// BuildKafkaDialer builds a *kafka.Dialer with SASL and TLS settings applied.
func BuildKafkaDialer(cfg KafkaConfig, clientID string, timeout time.Duration) (*kafka.Dialer, sasl.Mechanism, *tls.Config, error) {
	mechanism, err := BuildKafkaSASL(cfg)
	if err != nil {
		return nil, nil, nil, err
	}
	tlsCfg, tlsErr := BuildKafkaTLSConfig(cfg)
	if tlsErr != nil {
		return nil, nil, nil, fmt.Errorf("Kafka TLS 配置无效: %w", tlsErr)
	}
	if strings.TrimSpace(clientID) == "" {
		clientID = strings.TrimSpace(cfg.ClientID)
	}
	if clientID == "" {
		clientID = "twin-kafka-" + strings.ToLower(ulid.Make().String())
	}
	if timeout <= 0 {
		timeout = DefaultKafkaDialTimeout
	}
	return &kafka.Dialer{
		ClientID:      clientID,
		Timeout:       timeout,
		DualStack:     true,
		SASLMechanism: mechanism,
		TLS:           tlsCfg,
	}, mechanism, tlsCfg, nil
}

// ProbeKafkaConnection dials a Kafka broker with an isolated probe ClientID and fetches cluster metadata.
func ProbeKafkaConnection(ctx context.Context, cfg KafkaConfig) (string, int, error) {
	brokers, err := NormalizeKafkaBrokers(cfg.Brokers)
	if err != nil {
		return "", 0, err
	}
	timeout := DefaultKafkaDialTimeout
	if deadline, ok := ctx.Deadline(); ok {
		if rem := time.Until(deadline); rem > 0 && rem < timeout {
			timeout = rem
		}
	}
	probeID := "twin-kafka-probe-" + strings.ToLower(ulid.Make().String())
	dialer, _, _, err := BuildKafkaDialer(cfg, probeID, timeout)
	if err != nil {
		return "", 0, err
	}

	var lastErr error
	for _, broker := range brokers {
		conn, err := dialer.DialContext(ctx, "tcp", broker)
		if err != nil {
			lastErr = err
			continue
		}
		if deadline, ok := ctx.Deadline(); ok {
			_ = conn.SetDeadline(deadline)
		} else {
			_ = conn.SetDeadline(time.Now().Add(timeout))
		}
		clusterBrokers, metaErr := conn.Brokers()
		_ = conn.Close()
		if metaErr != nil {
			lastErr = metaErr
			continue
		}
		count := len(clusterBrokers)
		if count == 0 {
			count = 1
		}
		return broker, count, nil
	}
	if lastErr != nil {
		return "", 0, fmt.Errorf("Kafka Broker 连接/元数据握手失败: %w", lastErr)
	}
	return "", 0, fmt.Errorf("Kafka brokers 配置无效")
}
