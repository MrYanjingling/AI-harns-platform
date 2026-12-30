package datasource

import (
	"crypto/sha256"
	"crypto/tls"
	"database/sql"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"net"
	"net/http"
	"strings"
	"sync"
	"time"

	"github.com/redis/go-redis/v9"

	"harns-platform/pkg/twin/logging"
)

// Default pool parameters aligned with CDP backend configuration:
//   - SQL (ModelHikariConfig / TaosDBProperties):
//     maxOpen=10, minIdle=1, idleTimeout=10m, maxLifetime=30m
//   - Redis (DynamicRedisFactory / RedisConfigParam):
//     maxActive=8, maxIdle=8, minIdle=0, opTimeout=3000ms, dialTimeout=5s
//   - HTTP (CdpHttpClientProperties / PoolingHttpClientConnectionManager):
//     connectTimeout=5s, readHeaderTimeout=30s, maxIdle=200, maxIdlePerHost=20, maxConnsPerHost=50
const (
	DefaultSQLMaxOpenConns    = 10
	DefaultSQLMinIdleConns    = 1
	DefaultSQLConnMaxIdleTime = 10 * time.Minute
	DefaultSQLConnMaxLifetime = 30 * time.Minute

	DefaultRedisMaxActive       = 8
	DefaultRedisMinIdleConns    = 0
	DefaultRedisTimeoutMs       = 3000
	DefaultRedisDialTimeout     = 5 * time.Second
	DefaultRedisPoolWaitTimeout = 5 * time.Second
	DefaultRedisConnMaxIdleTime = 10 * time.Minute
	DefaultRedisConnMaxLifetime = 30 * time.Minute

	DefaultHTTPConnectTimeout    = 5 * time.Second
	DefaultHTTPReadHeaderTimeout = 30 * time.Second
	DefaultHTTPRequestTimeout    = 30 * time.Second
	DefaultHTTPMaxIdleConns      = 200
	DefaultHTTPMaxIdlePerHost    = 20
	DefaultHTTPMaxConnsPerHost   = 50
	DefaultHTTPIdleConnTimeout   = 90 * time.Second
)

var (
	httpTransportOnce           sync.Once
	sharedHTTPTransport         *http.Transport
	sharedInsecureHTTPTransport *http.Transport

	defaultPoolMgr = NewPoolManager()
)

func initSharedHTTPTransports() {
	httpTransportOnce.Do(func() {
		baseDialer := &net.Dialer{
			Timeout:   DefaultHTTPConnectTimeout,
			KeepAlive: 30 * time.Second,
		}
		sharedHTTPTransport = &http.Transport{
			Proxy:                 http.ProxyFromEnvironment,
			DialContext:           baseDialer.DialContext,
			ForceAttemptHTTP2:     true,
			MaxIdleConns:          DefaultHTTPMaxIdleConns,
			MaxIdleConnsPerHost:   DefaultHTTPMaxIdlePerHost,
			MaxConnsPerHost:       DefaultHTTPMaxConnsPerHost,
			IdleConnTimeout:       DefaultHTTPIdleConnTimeout,
			TLSHandshakeTimeout:   DefaultHTTPConnectTimeout,
			ResponseHeaderTimeout: DefaultHTTPReadHeaderTimeout,
			ExpectContinueTimeout: 1 * time.Second,
		}
		insecureClone := sharedHTTPTransport.Clone()
		insecureClone.TLSClientConfig = &tls.Config{
			MinVersion:         tls.VersionTLS12,
			InsecureSkipVerify: true, //nolint:gosec // user explicitly enabled skipTlsVerify on datasource
		}
		sharedInsecureHTTPTransport = insecureClone
	})
}

// SharedHTTPTransport returns the process-wide pooled *http.Transport.
func SharedHTTPTransport(skipTLSVerify bool) *http.Transport {
	initSharedHTTPTransports()
	if skipTLSVerify {
		return sharedInsecureHTTPTransport
	}
	return sharedHTTPTransport
}

// SharedHTTPClient returns an *http.Client backed by the shared pooled Transport.
func SharedHTTPClient(timeout time.Duration, skipTLSVerify bool) *http.Client {
	if timeout <= 0 {
		timeout = DefaultHTTPRequestTimeout
	}
	return &http.Client{
		Timeout:   timeout,
		Transport: SharedHTTPTransport(skipTLSVerify),
	}
}

// CloseIdleHTTPConnections flushes idle Keep-Alive connections across shared HTTP transports.
func CloseIdleHTTPConnections() {
	initSharedHTTPTransports()
	sharedHTTPTransport.CloseIdleConnections()
	sharedInsecureHTTPTransport.CloseIdleConnections()
}

type sqlPoolEntry struct {
	db          *sql.DB
	fingerprint string
}

type redisPoolEntry struct {
	client      redis.UniversalClient
	fingerprint string
}

type mqttClientEntry struct {
	client      *MultiplexedMQTTClient
	fingerprint string
}

type kafkaClientEntry struct {
	client      *MultiplexedKafkaClient
	fingerprint string
}

type httpTransportEntry struct {
	transport   *http.Transport
	fingerprint string
}

// PoolManager caches and manages per-datasource SQL (*sql.DB), Redis (*redis.Client),
// and multiplexed MQTT (*MultiplexedMQTTClient) / Kafka (*MultiplexedKafkaClient) instances,
// automatically rebuilding instances if configuration changes and closing them on
// datasource update/disable/delete or server shutdown.
type PoolManager struct {
	mu             sync.RWMutex
	sqlPools       map[string]sqlPoolEntry
	redisPools     map[string]redisPoolEntry
	mqttClients    map[string]mqttClientEntry
	kafkaClients   map[string]kafkaClientEntry
	httpTransports map[string]httpTransportEntry
}

// NewPoolManager creates an isolated PoolManager instance.
func NewPoolManager() *PoolManager {
	return &PoolManager{
		sqlPools:       make(map[string]sqlPoolEntry),
		redisPools:     make(map[string]redisPoolEntry),
		mqttClients:    make(map[string]mqttClientEntry),
		kafkaClients:   make(map[string]kafkaClientEntry),
		httpTransports: make(map[string]httpTransportEntry),
	}
}

// DefaultPoolManager returns the process-wide datasource connection pool manager.
func DefaultPoolManager() *PoolManager {
	return defaultPoolMgr
}

// AcquireSQLPool borrows the cached *sql.DB connection pool for ds, creating it lazily if needed.
// Callers MUST NOT close the returned *sql.DB.
func AcquireSQLPool(ds *Datasource) (*sql.DB, error) {
	return defaultPoolMgr.GetOrCreateSQLPool(ds)
}

// AcquireRedisPool borrows the cached Redis client for ds, creating it lazily if needed.
// Callers MUST NOT close the returned client.
func AcquireRedisPool(ds *Datasource) (redis.UniversalClient, error) {
	return defaultPoolMgr.GetOrCreateRedisPool(ds)
}

// EvictDatasourcePool closes and removes any cached SQL/Redis pool for datasourceID.
func EvictDatasourcePool(datasourceID string) {
	defaultPoolMgr.Evict(datasourceID)
}

// CloseAllPools closes all cached SQL and Redis connection pools and flushes idle HTTP connections.
func CloseAllPools() {
	defaultPoolMgr.CloseAll()
	CloseIdleHTTPConnections()
}

func poolKeyAndFingerprint(id, subType string, rawCfg json.RawMessage) (string, string) {
	h := sha256.New()
	_, _ = h.Write([]byte(strings.ToLower(strings.TrimSpace(subType))))
	_, _ = h.Write([]byte{'|'})
	_, _ = h.Write(rawCfg)
	fp := hex.EncodeToString(h.Sum(nil))

	trimmedID := strings.TrimSpace(id)
	if trimmedID == "" {
		return "anon:" + fp, fp
	}
	return trimmedID, fp
}

// GetOrCreateHTTPTransport returns the appropriate *http.Transport for cfg.
// Datasources without custom TLS material reuse the shared transports; datasources with
// custom CA/client certificates/serverName get a per-datasource cached transport keyed by
// datasourceID and TLS fingerprint.
func (m *PoolManager) GetOrCreateHTTPTransport(datasourceID string, cfg HTTPConfig) (*http.Transport, error) {
	eff := cfg.EffectiveTLSClientConfig()
	if eff == nil {
		eff = &TLSClientConfig{}
	}
	if !HasCustomTLS(eff) {
		return SharedHTTPTransport(eff.SkipTLSVerify), nil
	}
	tlsCfg, err := BuildTLSConfig(eff)
	if err != nil {
		return nil, err
	}
	fpRaw, _ := json.Marshal(eff)
	sum := sha256.Sum256(fpRaw)
	fp := hex.EncodeToString(sum[:])
	key := strings.TrimSpace(datasourceID)
	if key == "" {
		tr := SharedHTTPTransport(false).Clone()
		tr.TLSClientConfig = tlsCfg
		tr.DisableKeepAlives = true
		return tr, nil
	}
	m.mu.RLock()
	if entry, ok := m.httpTransports[key]; ok && entry.fingerprint == fp {
		m.mu.RUnlock()
		return entry.transport, nil
	}
	m.mu.RUnlock()

	m.mu.Lock()
	if entry, ok := m.httpTransports[key]; ok && entry.fingerprint == fp {
		m.mu.Unlock()
		return entry.transport, nil
	}
	var stale *http.Transport
	if prev, ok := m.httpTransports[key]; ok {
		stale = prev.transport
		delete(m.httpTransports, key)
	}
	tr := SharedHTTPTransport(false).Clone()
	tr.TLSClientConfig = tlsCfg
	m.httpTransports[key] = httpTransportEntry{transport: tr, fingerprint: fp}
	m.mu.Unlock()
	if stale != nil {
		stale.CloseIdleConnections()
	}
	return tr, nil
}

// GetOrCreateSQLPool returns a pooled *sql.DB for ds, recreating it if ds.DBType or ds.Config changed.
func (m *PoolManager) GetOrCreateSQLPool(ds *Datasource) (*sql.DB, error) {
	if ds == nil {
		return nil, fmt.Errorf("数据源不能为空")
	}
	dbType := strings.ToLower(strings.TrimSpace(ds.DBType))
	if dbType == "" {
		dbType = DBTypeMySQL
	}
	key, fp := poolKeyAndFingerprint(ds.ID, dbType, ds.Config)

	m.mu.RLock()
	if entry, ok := m.sqlPools[key]; ok && entry.fingerprint == fp {
		m.mu.RUnlock()
		return entry.db, nil
	}
	m.mu.RUnlock()

	var cfg DatabaseConfig
	if err := json.Unmarshal(ds.Config, &cfg); err != nil {
		return nil, fmt.Errorf("解析数据库数据源配置失败: %w", err)
	}

	m.mu.Lock()
	if entry, ok := m.sqlPools[key]; ok && entry.fingerprint == fp {
		m.mu.Unlock()
		return entry.db, nil
	}
	var staleDB *sql.DB
	if prev, ok := m.sqlPools[key]; ok {
		staleDB = prev.db
		delete(m.sqlPools, key)
	}

	db, err := OpenSQLDatabase(dbType, cfg)
	if err != nil {
		m.mu.Unlock()
		if staleDB != nil {
			_ = staleDB.Close()
		}
		return nil, err
	}
	applySQLPoolDefaults(db, cfg)
	m.sqlPools[key] = sqlPoolEntry{
		db:          db,
		fingerprint: fp,
	}
	m.mu.Unlock()

	if staleDB != nil {
		_ = staleDB.Close()
	}
	logging.V(1).InfoS("initialized SQL connection pool",
		"datasourceId", key, "dbType", dbType, "maxOpenConns", effectiveSQLMaxOpenConns(cfg))
	return db, nil
}

func effectiveSQLMaxOpenConns(cfg DatabaseConfig) int {
	if cfg.MaxOpenConns > 0 {
		return cfg.MaxOpenConns
	}
	return DefaultSQLMaxOpenConns
}

func applySQLPoolDefaults(db *sql.DB, cfg DatabaseConfig) {
	maxOpen := effectiveSQLMaxOpenConns(cfg)
	minIdle := DefaultSQLMinIdleConns
	if minIdle > maxOpen {
		minIdle = maxOpen
	}
	db.SetMaxOpenConns(maxOpen)
	db.SetMaxIdleConns(minIdle)
	db.SetConnMaxIdleTime(DefaultSQLConnMaxIdleTime)
	db.SetConnMaxLifetime(DefaultSQLConnMaxLifetime)
}

// BuildRedisUniversalClient constructs a single-node or cluster go-redis client from RedisConfig.
func BuildRedisUniversalClient(cfg RedisConfig) (redis.UniversalClient, error) {
	addresses, err := NormalizeAddressList(cfg.Addresses, 6379)
	if err != nil {
		return nil, fmt.Errorf("Redis 地址不能为空或格式无效: %w", err)
	}
	poolSize := cfg.MaxActive
	if poolSize <= 0 {
		poolSize = DefaultRedisMaxActive
	}
	opTimeout := time.Duration(DefaultRedisTimeoutMs) * time.Millisecond
	if cfg.TimeoutMs > 0 {
		opTimeout = time.Duration(cfg.TimeoutMs) * time.Millisecond
	}
	var tlsConfig *tls.Config
	if cfg.TLSEnabled() {
		var tlsErr error
		tlsConfig, tlsErr = BuildTLSConfig(cfg.TLS)
		if tlsErr != nil {
			return nil, fmt.Errorf("Redis TLS 配置无效: %w", tlsErr)
		}
	}
	mode := strings.ToLower(strings.TrimSpace(cfg.Mode))
	if mode == "" {
		mode = RedisModeSingle
	}
	if mode == RedisModeCluster {
		return redis.NewClusterClient(&redis.ClusterOptions{
			Addrs:           addresses,
			Username:        cfg.Username,
			Password:        cfg.Password,
			DialTimeout:     DefaultRedisDialTimeout,
			ReadTimeout:     opTimeout,
			WriteTimeout:    opTimeout,
			PoolTimeout:     DefaultRedisPoolWaitTimeout,
			PoolSize:        poolSize,
			MaxIdleConns:    poolSize,
			MinIdleConns:    DefaultRedisMinIdleConns,
			ConnMaxIdleTime: DefaultRedisConnMaxIdleTime,
			ConnMaxLifetime: DefaultRedisConnMaxLifetime,
			TLSConfig:       tlsConfig,
		}), nil
	}
	if mode == RedisModeSentinel {
		masterName := strings.TrimSpace(cfg.MasterName)
		if masterName == "" {
			return nil, fmt.Errorf("Redis 哨兵模式 masterName 不能为空")
		}
		return redis.NewFailoverClient(&redis.FailoverOptions{
			MasterName:      masterName,
			SentinelAddrs:   addresses,
			Username:        cfg.Username,
			Password:        cfg.Password,
			DB:              cfg.DB,
			DialTimeout:     DefaultRedisDialTimeout,
			ReadTimeout:     opTimeout,
			WriteTimeout:    opTimeout,
			PoolTimeout:     DefaultRedisPoolWaitTimeout,
			PoolSize:        poolSize,
			MaxIdleConns:    poolSize,
			MinIdleConns:    DefaultRedisMinIdleConns,
			ConnMaxIdleTime: DefaultRedisConnMaxIdleTime,
			ConnMaxLifetime: DefaultRedisConnMaxLifetime,
			TLSConfig:       tlsConfig,
		}), nil
	}
	if len(addresses) != 1 {
		return nil, fmt.Errorf("Redis 单机模式只能配置一个地址")
	}
	return redis.NewClient(&redis.Options{
		Addr:            addresses[0],
		Username:        cfg.Username,
		Password:        cfg.Password,
		DB:              cfg.DB,
		DialTimeout:     DefaultRedisDialTimeout,
		ReadTimeout:     opTimeout,
		WriteTimeout:    opTimeout,
		PoolTimeout:     DefaultRedisPoolWaitTimeout,
		PoolSize:        poolSize,
		MaxIdleConns:    poolSize,
		MinIdleConns:    DefaultRedisMinIdleConns,
		ConnMaxIdleTime: DefaultRedisConnMaxIdleTime,
		ConnMaxLifetime: DefaultRedisConnMaxLifetime,
		TLSConfig:       tlsConfig,
	}), nil
}

// GetOrCreateRedisPool returns a pooled Redis client for ds, recreating it if ds.Config changed.
func (m *PoolManager) GetOrCreateRedisPool(ds *Datasource) (redis.UniversalClient, error) {
	if ds == nil {
		return nil, fmt.Errorf("数据源不能为空")
	}
	key, fp := poolKeyAndFingerprint(ds.ID, TypeRedis, ds.Config)

	m.mu.RLock()
	if entry, ok := m.redisPools[key]; ok && entry.fingerprint == fp {
		m.mu.RUnlock()
		return entry.client, nil
	}
	m.mu.RUnlock()

	var cfg RedisConfig
	if err := json.Unmarshal(ds.Config, &cfg); err != nil {
		return nil, fmt.Errorf("解析 Redis 数据源配置失败: %w", err)
	}
	client, err := BuildRedisUniversalClient(cfg)
	if err != nil {
		return nil, err
	}

	m.mu.Lock()
	if entry, ok := m.redisPools[key]; ok && entry.fingerprint == fp {
		m.mu.Unlock()
		_ = client.Close()
		return entry.client, nil
	}
	var staleClient redis.UniversalClient
	if prev, ok := m.redisPools[key]; ok {
		staleClient = prev.client
		delete(m.redisPools, key)
	}

	m.redisPools[key] = redisPoolEntry{
		client:      client,
		fingerprint: fp,
	}
	m.mu.Unlock()

	if staleClient != nil {
		_ = staleClient.Close()
	}
	logging.V(1).InfoS("initialized Redis connection pool",
		"datasourceId", key, "mode", cfg.Mode, "addresses", cfg.Addresses)
	return client, nil
}

// GetOrCreateMQTTClient returns a per-datasource multiplexed *MultiplexedMQTTClient,
// recreating and closing any previous client if ds.Config changed.
func (m *PoolManager) GetOrCreateMQTTClient(ds *Datasource) (*MultiplexedMQTTClient, error) {
	if ds == nil {
		return nil, fmt.Errorf("数据源不能为空")
	}
	key, fp := poolKeyAndFingerprint(ds.ID, TypeMQTT, ds.Config)

	m.mu.RLock()
	if entry, ok := m.mqttClients[key]; ok && entry.fingerprint == fp {
		m.mu.RUnlock()
		return entry.client, nil
	}
	m.mu.RUnlock()

	var cfg MQTTConfig
	if err := json.Unmarshal(ds.Config, &cfg); err != nil {
		return nil, fmt.Errorf("解析 MQTT 数据源配置失败: %w", err)
	}
	muxClient, err := newMultiplexedMQTTClient(key, fp, cfg)
	if err != nil {
		return nil, err
	}

	m.mu.Lock()
	if entry, ok := m.mqttClients[key]; ok && entry.fingerprint == fp {
		m.mu.Unlock()
		return entry.client, nil
	}
	var staleMQTT *MultiplexedMQTTClient
	if prev, ok := m.mqttClients[key]; ok {
		staleMQTT = prev.client
		delete(m.mqttClients, key)
	}
	m.mqttClients[key] = mqttClientEntry{
		client:      muxClient,
		fingerprint: fp,
	}
	m.mu.Unlock()

	if staleMQTT != nil {
		staleMQTT.Close()
	}
	logging.V(1).InfoS("initialized multiplexed MQTT client", "datasourceId", key, "broker", muxClient.brokerURL)
	return muxClient, nil
}

// GetOrCreateKafkaClient returns a per-datasource multiplexed *MultiplexedKafkaClient,
// recreating and closing any previous client if ds.Config changed.
func (m *PoolManager) GetOrCreateKafkaClient(ds *Datasource) (*MultiplexedKafkaClient, error) {
	if ds == nil {
		return nil, fmt.Errorf("数据源不能为空")
	}
	key, fp := poolKeyAndFingerprint(ds.ID, TypeKafka, ds.Config)

	m.mu.RLock()
	if entry, ok := m.kafkaClients[key]; ok && entry.fingerprint == fp {
		m.mu.RUnlock()
		return entry.client, nil
	}
	m.mu.RUnlock()

	var cfg KafkaConfig
	if err := json.Unmarshal(ds.Config, &cfg); err != nil {
		return nil, fmt.Errorf("解析 Kafka 数据源配置失败: %w", err)
	}
	muxClient, err := newMultiplexedKafkaClient(key, fp, cfg)
	if err != nil {
		return nil, err
	}

	m.mu.Lock()
	if entry, ok := m.kafkaClients[key]; ok && entry.fingerprint == fp {
		m.mu.Unlock()
		muxClient.Close()
		return entry.client, nil
	}
	var staleKafka *MultiplexedKafkaClient
	if prev, ok := m.kafkaClients[key]; ok {
		staleKafka = prev.client
		delete(m.kafkaClients, key)
	}
	m.kafkaClients[key] = kafkaClientEntry{
		client:      muxClient,
		fingerprint: fp,
	}
	m.mu.Unlock()

	if staleKafka != nil {
		staleKafka.Close()
	}
	logging.V(1).InfoS("initialized multiplexed Kafka client", "datasourceId", key, "brokers", muxClient.brokers)
	return muxClient, nil
}

// UnpinMQTTDataset removes a dataset's pinned topic subscription from the cached MQTT client (if present).
func (m *PoolManager) UnpinMQTTDataset(datasourceID, datasetID string) {
	key := strings.TrimSpace(datasourceID)
	m.mu.RLock()
	entry, ok := m.mqttClients[key]
	m.mu.RUnlock()
	if ok && entry.client != nil {
		entry.client.UnpinDataset(datasetID)
	}
}

// UnpinKafkaDataset removes a dataset's pinned topic stream from the cached Kafka client (if present).
func (m *PoolManager) UnpinKafkaDataset(datasourceID, datasetID string) {
	key := strings.TrimSpace(datasourceID)
	m.mu.RLock()
	entry, ok := m.kafkaClients[key]
	m.mu.RUnlock()
	if ok && entry.client != nil {
		entry.client.UnpinDataset(datasetID)
	}
}

// Evict closes and removes any cached SQL/Redis pool or multiplexed MQTT/Kafka client for datasourceID.
func (m *PoolManager) Evict(datasourceID string) {
	key := strings.TrimSpace(datasourceID)
	if key == "" {
		return
	}
	var (
		staleDB     *sql.DB
		staleClient redis.UniversalClient
		staleMQTT   *MultiplexedMQTTClient
		staleKafka  *MultiplexedKafkaClient
		staleHTTP   *http.Transport
	)
	m.mu.Lock()
	if sqlEntry, ok := m.sqlPools[key]; ok {
		staleDB = sqlEntry.db
		delete(m.sqlPools, key)
	}
	if rdsEntry, ok := m.redisPools[key]; ok {
		staleClient = rdsEntry.client
		delete(m.redisPools, key)
	}
	if mqttEntry, ok := m.mqttClients[key]; ok {
		staleMQTT = mqttEntry.client
		delete(m.mqttClients, key)
	}
	if kafkaEntry, ok := m.kafkaClients[key]; ok {
		staleKafka = kafkaEntry.client
		delete(m.kafkaClients, key)
	}
	if httpEntry, ok := m.httpTransports[key]; ok {
		staleHTTP = httpEntry.transport
		delete(m.httpTransports, key)
	}
	m.mu.Unlock()

	if staleDB != nil {
		logging.V(1).InfoS("closing evicted SQL connection pool", "datasourceId", key)
		_ = staleDB.Close()
	}
	if staleClient != nil {
		logging.V(1).InfoS("closing evicted Redis connection pool", "datasourceId", key)
		_ = staleClient.Close()
	}
	if staleMQTT != nil {
		logging.V(1).InfoS("closing evicted multiplexed MQTT client", "datasourceId", key)
		staleMQTT.Close()
	}
	if staleKafka != nil {
		logging.V(1).InfoS("closing evicted multiplexed Kafka client", "datasourceId", key)
		staleKafka.Close()
	}
	if staleHTTP != nil {
		staleHTTP.CloseIdleConnections()
	}
}

// Stats returns the current count of active SQL and Redis datasource pools (primarily for monitoring/testing).
func (m *PoolManager) Stats() (sqlPoolCount, redisPoolCount int) {
	m.mu.RLock()
	defer m.mu.RUnlock()
	return len(m.sqlPools), len(m.redisPools)
}

// HubStats returns the current count of cached multiplexed MQTT and Kafka datasource clients.
func (m *PoolManager) HubStats() (mqttClientCount, kafkaClientCount int) {
	m.mu.RLock()
	defer m.mu.RUnlock()
	return len(m.mqttClients), len(m.kafkaClients)
}

// CloseAll closes and clears all managed SQL/Redis connection pools and multiplexed MQTT/Kafka clients.
func (m *PoolManager) CloseAll() {
	m.mu.Lock()
	sqlList := make([]*sql.DB, 0, len(m.sqlPools))
	for k, v := range m.sqlPools {
		sqlList = append(sqlList, v.db)
		delete(m.sqlPools, k)
	}
	rdsList := make([]redis.UniversalClient, 0, len(m.redisPools))
	for k, v := range m.redisPools {
		rdsList = append(rdsList, v.client)
		delete(m.redisPools, k)
	}
	mqttList := make([]*MultiplexedMQTTClient, 0, len(m.mqttClients))
	for k, v := range m.mqttClients {
		mqttList = append(mqttList, v.client)
		delete(m.mqttClients, k)
	}
	kafkaList := make([]*MultiplexedKafkaClient, 0, len(m.kafkaClients))
	for k, v := range m.kafkaClients {
		kafkaList = append(kafkaList, v.client)
		delete(m.kafkaClients, k)
	}
	httpList := make([]*http.Transport, 0, len(m.httpTransports))
	for k, v := range m.httpTransports {
		httpList = append(httpList, v.transport)
		delete(m.httpTransports, k)
	}
	m.mu.Unlock()

	for _, db := range sqlList {
		_ = db.Close()
	}
	for _, cl := range rdsList {
		_ = cl.Close()
	}
	for _, mc := range mqttList {
		mc.Close()
	}
	for _, kc := range kafkaList {
		kc.Close()
	}
	for _, tr := range httpList {
		tr.CloseIdleConnections()
	}
}
