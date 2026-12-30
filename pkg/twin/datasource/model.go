package datasource

import (
	"encoding/json"
	"strings"
	"time"

	"harns-platform/pkg/twin/apis"
)

// Supported datasource types.
const (
	TypeHTTP         = "http"
	TypeDatabase     = "database"
	TypeWebSocket    = "websocket"
	TypeMQTT         = "mqtt"
	TypeRedis        = "redis"
	TypeKafka        = "kafka"
	TypeHarnsGateway = "harnsGateway"
	TypeHarnsIoT     = "harnsIot"
)

// Supported database sub-types when type == "database".
const (
	DBTypeMySQL      = "mysql"
	DBTypePostgreSQL = "postgresql"
	DBTypeOracle     = "oracle"
	DBTypeSQLServer  = "sqlserver"
	DBTypeTDengine   = "tdengine"
	DBTypeInfluxDB   = "influxdb"
	DBTypeClickHouse = "clickhouse"
	DBTypeDM         = "dm"
	DBTypeKingbase   = "kingbase"
)

// Status values.
const (
	StatusDisabled = 0
	StatusEnabled  = 1
)

// Connection test status values.
const (
	ConnectStatusUnknown = 0
	ConnectStatusOK      = 1
	ConnectStatusFailed  = 2
)

var validTypes = map[string]struct{}{
	TypeHTTP:         {},
	TypeDatabase:     {},
	TypeWebSocket:    {},
	TypeMQTT:         {},
	TypeRedis:        {},
	TypeKafka:        {},
	TypeHarnsGateway: {},
	TypeHarnsIoT:     {},
}

var validDBTypes = map[string]struct{}{
	DBTypeMySQL:      {},
	DBTypePostgreSQL: {},
	DBTypeOracle:     {},
	DBTypeSQLServer:  {},
	DBTypeTDengine:   {},
	DBTypeInfluxDB:   {},
	DBTypeClickHouse: {},
	DBTypeDM:         {},
	DBTypeKingbase:   {},
}

func IsValidType(t string) bool {
	_, ok := validTypes[t]
	return ok
}

func IsValidDBType(t string) bool {
	_, ok := validDBTypes[strings.ToLower(strings.TrimSpace(t))]
	return ok
}

// Datasource represents a row in the `datasource` table.
type Datasource struct {
	ID                string          `json:"id"`
	Name              string          `json:"name"`
	Type              string          `json:"type"`
	DBType            string          `json:"dbType,omitempty"`
	Status            int             `json:"status"`
	Config            json.RawMessage `json:"config"`
	LastConnectStatus int             `json:"lastConnectStatus"`
	LastConnectError  string          `json:"lastConnectError,omitempty"`
	LastConnectTime   *time.Time      `json:"lastConnectTime,omitempty"`
	Description       string          `json:"description,omitempty"`
	CreatedBy         string          `json:"createdBy"`
	UpdatedBy         string          `json:"updatedBy"`
	CreatedAt         time.Time       `json:"createdAt"`
	UpdatedAt         time.Time       `json:"updatedAt"`
}

// HTTPConfig defines connection settings for type == "http".
// Authentication headers (e.g. Authorization, X-API-Key) are passed directly via Headers.
type HTTPConfig struct {
	BaseURL       string            `json:"baseUrl"`
	HealthPath    string            `json:"healthPath,omitempty"`
	TimeoutMs     int               `json:"timeoutMs,omitempty"`
	SkipTLSVerify *bool             `json:"skipTlsVerify,omitempty"`
	Headers       map[string]string `json:"headers,omitempty"`
}

// SkipTLSVerifyEnabled reports whether TLS certificate verification should be
// skipped. When skipTlsVerify is not explicitly configured, https URLs default
// to skipping verification (typically internal self-signed certificates).
func (c HTTPConfig) SkipTLSVerifyEnabled() bool {
	if c.SkipTLSVerify != nil {
		return *c.SkipTLSVerify
	}
	return strings.HasPrefix(strings.ToLower(strings.TrimSpace(c.BaseURL)), "https://")
}

// DatabaseConfig defines connection settings for type == "database".
type DatabaseConfig struct {
	Address      string `json:"address"`
	Database     string `json:"database"`
	Schema       string `json:"schema,omitempty"`
	Username     string `json:"username"`
	Password     string `json:"password,omitempty"`
	Params       string `json:"params,omitempty"`
	MaxOpenConns int    `json:"maxOpenConns,omitempty"`
}

// WebSocketConfig defines connection settings for type == "websocket".
type WebSocketConfig struct {
	URL                 string            `json:"url"`
	Headers             map[string]string `json:"headers,omitempty"`
	Token               string            `json:"token,omitempty"`
	HeartbeatIntervalMs int               `json:"heartbeatIntervalMs,omitempty"`
	ReconnectIntervalMs int               `json:"reconnectIntervalMs,omitempty"`
}

// MQTTConfig defines connection settings for type == "mqtt".
type MQTTConfig struct {
	BrokerURL       string `json:"brokerUrl"`
	ClientID        string `json:"clientId,omitempty"`
	Username        string `json:"username,omitempty"`
	Password        string `json:"password,omitempty"`
	KeepAliveSec    int    `json:"keepAliveSec,omitempty"`
	CleanSession    *bool  `json:"cleanSession,omitempty"`
	QoS             int    `json:"qos,omitempty"`
	SkipTLSVerify   *bool  `json:"skipTlsVerify,omitempty"`
	AutoSyncDataset bool   `json:"autoSyncDataset,omitempty"`
}

// CleanSessionEnabled returns the configured CleanSession flag (default true, aligned with CDP mqtt.client.clean-session).
func (c MQTTConfig) CleanSessionEnabled() bool {
	if c.CleanSession != nil {
		return *c.CleanSession
	}
	return true
}

// SkipTLSVerifyEnabled reports whether TLS certificate verification should be skipped for mqtts/ssl/wss connections.
func (c MQTTConfig) SkipTLSVerifyEnabled() bool {
	if c.SkipTLSVerify != nil {
		return *c.SkipTLSVerify
	}
	return false
}

// RedisConfig defines connection settings for type == "redis".
const (
	RedisModeSingle   = "single"
	RedisModeCluster  = "cluster"
	RedisModeSentinel = "sentinel"
)

type RedisConfig struct {
	Mode       string   `json:"mode,omitempty"`
	Addresses  []string `json:"addresses,omitempty"`
	MasterName string   `json:"masterName,omitempty"`
	DB         int      `json:"db,omitempty"`
	Username   string   `json:"username,omitempty"`
	Password   string   `json:"password,omitempty"`
	TLS        bool     `json:"tls,omitempty"`
	MaxActive  int      `json:"maxActive,omitempty"`
	TimeoutMs  int      `json:"timeoutMs,omitempty"`
}

// Supported Kafka SASL mechanisms.
const (
	KafkaSASLNone        = "none"
	KafkaSASLPlain       = "plain"
	KafkaSASLScramSHA256 = "scram-sha-256"
	KafkaSASLScramSHA512 = "scram-sha-512"
)

// KafkaConfig defines connection settings for type == "kafka".
type KafkaConfig struct {
	Brokers       []string `json:"brokers"`
	ClientID      string   `json:"clientId,omitempty"`
	GroupID       string   `json:"groupId,omitempty"`
	SASLMechanism string   `json:"saslMechanism,omitempty"` // none / plain / scram-sha-256 / scram-sha-512
	Username      string   `json:"username,omitempty"`
	Password      string   `json:"password,omitempty"`
	TLS           bool     `json:"tls,omitempty"`
	SkipTLSVerify bool     `json:"skipTlsVerify,omitempty"`
}

// HarnsGatewayConfig defines connection settings for type == "harnsGateway".
type HarnsGatewayConfig struct {
	ServerURL       string            `json:"serverUrl"`
	GatewayID       string            `json:"gatewayId,omitempty"`
	Secret          string            `json:"secret,omitempty"`
	HealthURL       string            `json:"healthUrl,omitempty"`
	AutoSyncDataset bool              `json:"autoSyncDataset"`
	TimeoutMs       int               `json:"timeoutMs,omitempty"`
	SkipTLSVerify   bool              `json:"skipTlsVerify,omitempty"`
	Headers         map[string]string `json:"headers,omitempty"`
}

// HarnsIoTConfig defines connection settings for type == "harnsIot".
type HarnsIoTConfig struct {
	ServerURL       string            `json:"serverUrl"`
	ClientID        string            `json:"clientId,omitempty"`
	ClientSecret    string            `json:"clientSecret,omitempty"`
	HealthURL       string            `json:"healthUrl,omitempty"`
	AutoSyncDataset bool              `json:"autoSyncDataset"`
	TimeoutMs       int               `json:"timeoutMs,omitempty"`
	SkipTLSVerify   bool              `json:"skipTlsVerify,omitempty"`
	Headers         map[string]string `json:"headers,omitempty"`
}

// HarnsCustomConfig defines legacy extensible settings.
type HarnsCustomConfig struct {
	BaseURL  string         `json:"baseUrl,omitempty"`
	Endpoint string         `json:"endpoint,omitempty"`
	Host     string         `json:"host,omitempty"`
	Port     int            `json:"port,omitempty"`
	Token    string         `json:"token,omitempty"`
	Extra    map[string]any `json:"extra,omitempty"`
}

// ListQuery filters GET /api/v1/datasources.
type ListQuery struct {
	apis.PageQuery
	Type    string `form:"type"`
	Keyword string `form:"keyword"`
	Status  string `form:"status"`
}

// CreateRequest is the payload for POST /api/v1/datasources.
type CreateRequest struct {
	ID          string          `json:"id"`
	Name        string          `json:"name"`
	Type        string          `json:"type"`
	DBType      string          `json:"dbType"`
	Status      *int            `json:"status"`
	Config      json.RawMessage `json:"config"`
	Description string          `json:"description"`
}

// UpdateRequest is the payload for PUT /api/v1/datasources/:id.
type UpdateRequest struct {
	Name        *string         `json:"name"`
	Type        *string         `json:"type"`
	DBType      *string         `json:"dbType"`
	Status      *int            `json:"status"`
	Config      json.RawMessage `json:"config"`
	Description *string         `json:"description"`
}

// UpdateStatusRequest is the payload for PATCH /api/v1/datasources/:id/status.
type UpdateStatusRequest struct {
	Status int `json:"status"`
}

// TestRequest is the payload for POST /api/v1/datasources/test.
type TestRequest struct {
	Type   string          `json:"type"`
	DBType string          `json:"dbType"`
	Config json.RawMessage `json:"config"`
}

// TestResult describes the outcome of a datasource connectivity check.
type TestResult struct {
	Connected bool      `json:"connected"`
	Status    int       `json:"status"` // 1=成功, 2=失败
	LatencyMs int64     `json:"latencyMs"`
	Message   string    `json:"message"`
	TestedAt  time.Time `json:"testedAt"`

	// gatewayID carries the gatewayId reported by a Harns Gateway health
	// response so callers can persist it when it changes. Never serialized.
	gatewayID string
}

// SyncResult describes the outcome of auto/manual dataset synchronization (e.g. harnsGateway collections).
type SyncResult struct {
	Synced  int    `json:"synced"`
	Created int    `json:"created"`
	Updated int    `json:"updated"`
	Message string `json:"message"`
}
