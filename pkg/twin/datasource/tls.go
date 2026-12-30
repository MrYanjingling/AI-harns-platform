package datasource

import (
	"crypto/tls"
	"crypto/x509"
	"encoding/json"
	"errors"
	"strings"
	"time"

	"harns-platform/pkg/twin/validation"
)

// TLSClientKeyMask is the masked placeholder used by admin UIs for a retained client private key.
const TLSClientKeyMask = "******"

// TLSClientConfig is the shared TLS configuration persisted under datasource.config.tls.
// Certificate and key material are stored inline as PEM text (no host file paths).
type TLSClientConfig struct {
	Enabled       bool   `json:"enabled,omitempty"`
	SkipTLSVerify bool   `json:"skipTlsVerify,omitempty"`
	ServerName    string `json:"serverName,omitempty"`
	CACert        string `json:"caCert,omitempty"`
	MutualTLS     bool   `json:"mutualTls,omitempty"`
	ClientCert    string `json:"clientCert,omitempty"`
	ClientKey     string `json:"clientKey,omitempty"`
	// ClearClientKey is a write-only edit control; it is stripped before persistence.
	ClearClientKey bool `json:"clearClientKey,omitempty"`
}

func normalizePEMText(v string) string {
	v = strings.TrimSpace(strings.ReplaceAll(v, "\r\n", "\n"))
	return v
}

// NormalizeTLSClientConfig trims textual fields and normalizes PEM line endings.
func NormalizeTLSClientConfig(cfg *TLSClientConfig) *TLSClientConfig {
	if cfg == nil {
		return nil
	}
	cp := *cfg
	cp.ServerName = strings.TrimSpace(cp.ServerName)
	cp.CACert = normalizePEMText(cp.CACert)
	cp.ClientCert = normalizePEMText(cp.ClientCert)
	cp.ClientKey = normalizePEMText(cp.ClientKey)
	cp.ClearClientKey = false
	return &cp
}

func appendTLSIssues(issues []validation.FieldIssue, cfg *TLSClientConfig) []validation.FieldIssue {
	if cfg == nil {
		return issues
	}
	if cfg.CACert != "" {
		pool := x509.NewCertPool()
		if !pool.AppendCertsFromPEM([]byte(cfg.CACert)) {
			issues = append(issues, validation.FieldIssue{
				Field: "config.tls.caCert",
				MsgID: "validate.datasource_tls_ca_invalid",
			})
		}
	}
	hasCert := strings.TrimSpace(cfg.ClientCert) != ""
	hasKey := strings.TrimSpace(cfg.ClientKey) != ""
	if cfg.MutualTLS || hasCert || hasKey {
		if !hasCert {
			issues = append(issues, validation.FieldIssue{
				Field: "config.tls.clientCert",
				MsgID: "validate.datasource_tls_client_cert_required",
			})
		}
		if !hasKey {
			issues = append(issues, validation.FieldIssue{
				Field: "config.tls.clientKey",
				MsgID: "validate.datasource_tls_client_key_required",
			})
		}
		if hasCert && hasKey {
			pair, err := tls.X509KeyPair([]byte(cfg.ClientCert), []byte(cfg.ClientKey))
			if err != nil {
				issues = append(issues, validation.FieldIssue{
					Field: "config.tls.clientKey",
					MsgID: "validate.datasource_tls_keypair_invalid",
				})
			} else if len(pair.Certificate) > 0 {
				if leaf, parseErr := x509.ParseCertificate(pair.Certificate[0]); parseErr == nil {
					now := time.Now()
					if now.After(leaf.NotAfter) || now.Before(leaf.NotBefore) {
						issues = append(issues, validation.FieldIssue{
							Field: "config.tls.clientCert",
							MsgID: "validate.datasource_tls_client_cert_expired",
						})
					}
				}
			}
		}
	}
	return issues
}

// ValidateTLSClientConfig validates CA/client certificate PEM content and key pairing.
func ValidateTLSClientConfig(cfg *TLSClientConfig) []validation.FieldIssue {
	return appendTLSIssues(nil, cfg)
}

// HasCustomTLS reports whether cfg requires a datasource-specific TLS transport
// (custom CA, client certificate/key, or explicit SNI serverName).
func HasCustomTLS(cfg *TLSClientConfig) bool {
	if cfg == nil {
		return false
	}
	return strings.TrimSpace(cfg.CACert) != "" ||
		strings.TrimSpace(cfg.ClientCert) != "" ||
		strings.TrimSpace(cfg.ClientKey) != "" ||
		cfg.MutualTLS ||
		strings.TrimSpace(cfg.ServerName) != ""
}

// BuildTLSConfig builds a *tls.Config from TLSClientConfig. The custom CA is appended
// to the system cert pool so public and private CAs can be used together.
func BuildTLSConfig(cfg *TLSClientConfig) (*tls.Config, error) {
	if cfg == nil {
		return &tls.Config{MinVersion: tls.VersionTLS12}, nil
	}
	tlsCfg := &tls.Config{
		MinVersion:         tls.VersionTLS12,
		InsecureSkipVerify: cfg.SkipTLSVerify, //nolint:gosec // explicitly controlled by datasource TLS config
		ServerName:         strings.TrimSpace(cfg.ServerName),
	}
	if ca := strings.TrimSpace(cfg.CACert); ca != "" {
		pool, err := x509.SystemCertPool()
		if err != nil || pool == nil {
			pool = x509.NewCertPool()
		}
		if !pool.AppendCertsFromPEM([]byte(ca)) {
			return nil, errors.New("CA 证书 PEM 格式无效")
		}
		tlsCfg.RootCAs = pool
	}
	if cert := strings.TrimSpace(cfg.ClientCert); cert != "" || strings.TrimSpace(cfg.ClientKey) != "" {
		pair, err := tls.X509KeyPair([]byte(cfg.ClientCert), []byte(cfg.ClientKey))
		if err != nil {
			return nil, errors.New("客户端证书或私钥无效，或公私钥不匹配")
		}
		if len(pair.Certificate) > 0 {
			if leaf, parseErr := x509.ParseCertificate(pair.Certificate[0]); parseErr == nil {
				now := time.Now()
				if now.After(leaf.NotAfter) || now.Before(leaf.NotBefore) {
					return nil, errors.New("客户端证书已过期或尚未生效")
				}
			}
		}
		tlsCfg.Certificates = []tls.Certificate{pair}
	}
	return tlsCfg, nil
}

func (c HTTPConfig) EffectiveTLSClientConfig() *TLSClientConfig {
	return NormalizeTLSClientConfig(c.TLS)
}

func (c MQTTConfig) EffectiveTLSClientConfig() *TLSClientConfig {
	return NormalizeTLSClientConfig(c.TLS)
}

func (c WebSocketConfig) EffectiveTLSClientConfig() *TLSClientConfig {
	return NormalizeTLSClientConfig(c.TLS)
}

func (c HarnsGatewayConfig) EffectiveTLSClientConfig() *TLSClientConfig {
	return NormalizeTLSClientConfig(c.TLS)
}

func (c HarnsIoTConfig) EffectiveTLSClientConfig() *TLSClientConfig {
	return NormalizeTLSClientConfig(c.TLS)
}

func (c DatabaseConfig) EffectiveTLSClientConfig() *TLSClientConfig {
	if c.TLS == nil {
		return nil
	}
	return NormalizeTLSClientConfig(c.TLS)
}

func (c DatabaseConfig) TLSEnabled() bool {
	return c.TLS != nil && c.TLS.Enabled
}

func (c RedisConfig) TLSEnabled() bool {
	return c.TLS != nil && c.TLS.Enabled
}

func (c KafkaConfig) TLSEnabled() bool {
	return c.TLS != nil && c.TLS.Enabled
}

// PreserveTLSClientKey keeps the existing nested config.tls.clientKey when the incoming
// config carries the mask placeholder or an empty key without clearClientKey=true.
func PreserveTLSClientKey(existingRaw, incomingRaw json.RawMessage) json.RawMessage {
	if len(incomingRaw) == 0 || len(existingRaw) == 0 {
		return incomingRaw
	}
	var existingObj, incomingObj map[string]any
	if json.Unmarshal(existingRaw, &existingObj) != nil || json.Unmarshal(incomingRaw, &incomingObj) != nil {
		return incomingRaw
	}
	incomingTLS, ok := incomingObj["tls"].(map[string]any)
	if !ok {
		return incomingRaw
	}
	existingTLS, _ := existingObj["tls"].(map[string]any)
	existingKey, _ := existingTLS["clientKey"].(string)
	incomingKey, _ := incomingTLS["clientKey"].(string)
	clearKey, _ := incomingTLS["clearClientKey"].(bool)
	delete(incomingTLS, "clearClientKey")
	if incomingKey == TLSClientKeyMask || (incomingKey == "" && !clearKey) {
		if existingKey != "" && existingKey != TLSClientKeyMask {
			incomingTLS["clientKey"] = existingKey
		} else if incomingKey == TLSClientKeyMask {
			delete(incomingTLS, "clientKey")
		}
	}
	raw, err := json.Marshal(incomingObj)
	if err != nil {
		return incomingRaw
	}
	return raw
}
