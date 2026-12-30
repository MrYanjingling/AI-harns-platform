package datasource

import (
	"bufio"
	"context"
	"encoding/json"
	"net"
	"strconv"
	"strings"
	"testing"
	"time"

	"github.com/redis/go-redis/v9"
)

func TestSharedHTTPTransportReuseAndDefaults(t *testing.T) {
	c1, err := BuildHTTPClient(HTTPConfig{BaseURL: "http://127.0.0.1:8080", TimeoutMs: 5000})
	if err != nil {
		t.Fatalf("BuildHTTPClient c1: %v", err)
	}
	c2, err := BuildHTTPClient(HTTPConfig{BaseURL: "http://127.0.0.1:8081", TimeoutMs: 12000})
	if err != nil {
		t.Fatalf("BuildHTTPClient c2: %v", err)
	}
	if c1.Transport != c2.Transport {
		t.Fatalf("expected standard HTTP clients to share the same pooled *http.Transport")
	}
	if c1.Timeout != 5*time.Second || c2.Timeout != 12*time.Second {
		t.Fatalf("unexpected client timeouts: c1=%v c2=%v", c1.Timeout, c2.Timeout)
	}

	cInsecure1, err := BuildHTTPClient(HTTPConfig{BaseURL: "https://127.0.0.1:8443", TLS: &TLSClientConfig{SkipTLSVerify: true}})
	if err != nil {
		t.Fatalf("BuildHTTPClient insecure 1: %v", err)
	}
	cInsecure2, err := BuildHTTPClient(HTTPConfig{BaseURL: "https://127.0.0.1:9443", TLS: &TLSClientConfig{SkipTLSVerify: true}})
	if err != nil {
		t.Fatalf("BuildHTTPClient insecure 2: %v", err)
	}
	if cInsecure1.Transport != cInsecure2.Transport {
		t.Fatalf("expected insecure HTTP clients to share the same insecure pooled *http.Transport")
	}
	if cInsecure1.Transport == c1.Transport {
		t.Fatalf("expected TLS-verified and skipTlsVerify transports to remain isolated")
	}

	tr := SharedHTTPTransport(false)
	if tr.MaxIdleConns != DefaultHTTPMaxIdleConns ||
		tr.MaxIdleConnsPerHost != DefaultHTTPMaxIdlePerHost ||
		tr.MaxConnsPerHost != DefaultHTTPMaxConnsPerHost ||
		tr.ResponseHeaderTimeout != DefaultHTTPReadHeaderTimeout {
		t.Fatalf("unexpected transport defaults: maxIdle=%d maxIdlePerHost=%d maxPerHost=%d headerTimeout=%v",
			tr.MaxIdleConns, tr.MaxIdleConnsPerHost, tr.MaxConnsPerHost, tr.ResponseHeaderTimeout)
	}
	CloseIdleHTTPConnections()
}

func TestPoolManagerSQLAndRedisReuseRotationAndEviction(t *testing.T) {
	mgr := NewPoolManager()
	defer mgr.CloseAll()

	// 1. SQL Pool reuse, CDP defaults, config-change rotation, and eviction.
	sqlDS := &Datasource{
		ID:     "ds-sql-1",
		Type:   TypeDatabase,
		DBType: DBTypeMySQL,
		Config: json.RawMessage(`{"address":"127.0.0.1:3306","username":"root","password":"secret","database":"twin"}`),
	}
	db1, err := mgr.GetOrCreateSQLPool(sqlDS)
	if err != nil {
		t.Fatalf("GetOrCreateSQLPool failed: %v", err)
	}
	db2, err := mgr.GetOrCreateSQLPool(sqlDS)
	if err != nil {
		t.Fatalf("second GetOrCreateSQLPool failed: %v", err)
	}
	if db1 != db2 {
		t.Fatalf("expected identical *sql.DB pool pointer on repeated calls")
	}
	if db1.Stats().MaxOpenConnections != DefaultSQLMaxOpenConns {
		t.Fatalf("expected MaxOpenConnections=%d, got %d", DefaultSQLMaxOpenConns, db1.Stats().MaxOpenConnections)
	}

	// Mutating datasource config rotates the pool and closes the stale *sql.DB.
	sqlDSUpdated := &Datasource{
		ID:     "ds-sql-1",
		Type:   TypeDatabase,
		DBType: DBTypeMySQL,
		Config: json.RawMessage(`{"address":"127.0.0.1:3306","username":"root","password":"secret","database":"twin_v2","maxOpenConns":24}`),
	}
	db3, err := mgr.GetOrCreateSQLPool(sqlDSUpdated)
	if err != nil {
		t.Fatalf("GetOrCreateSQLPool after config update failed: %v", err)
	}
	if db3 == db1 {
		t.Fatalf("expected new *sql.DB pool after datasource config changed")
	}
	if db3.Stats().MaxOpenConnections != 24 {
		t.Fatalf("expected custom MaxOpenConnections=24, got %d", db3.Stats().MaxOpenConnections)
	}

	// 2. Redis Pool reuse, CDP defaults, and eviction.
	rdsDS := &Datasource{
		ID:     "ds-redis-1",
		Type:   TypeRedis,
		Config: json.RawMessage(`{"mode":"single","addresses":["127.0.0.1:6379"],"db":0}`),
	}
	rc1, err := mgr.GetOrCreateRedisPool(rdsDS)
	if err != nil {
		t.Fatalf("GetOrCreateRedisPool failed: %v", err)
	}
	rc2, err := mgr.GetOrCreateRedisPool(rdsDS)
	if err != nil {
		t.Fatalf("second GetOrCreateRedisPool failed: %v", err)
	}
	if rc1 != rc2 {
		t.Fatalf("expected identical Redis client pool pointer on repeated calls")
	}
	singleClient, ok := rc1.(*redis.Client)
	if !ok {
		t.Fatalf("expected *redis.Client for single mode, got %T", rc1)
	}
	if singleClient.Options().PoolSize != DefaultRedisMaxActive {
		t.Fatalf("expected Redis PoolSize=%d, got %d", DefaultRedisMaxActive, singleClient.Options().PoolSize)
	}
	if singleClient.Options().ReadTimeout != time.Duration(DefaultRedisTimeoutMs)*time.Millisecond {
		t.Fatalf("expected Redis ReadTimeout=%dms, got %v", DefaultRedisTimeoutMs, singleClient.Options().ReadTimeout)
	}

	sqlCnt, rdsCnt := mgr.Stats()
	if sqlCnt != 1 || rdsCnt != 1 {
		t.Fatalf("expected 1 SQL pool and 1 Redis pool, got sql=%d redis=%d", sqlCnt, rdsCnt)
	}

	mgr.Evict("ds-sql-1")
	sqlCnt, rdsCnt = mgr.Stats()
	if sqlCnt != 0 || rdsCnt != 1 {
		t.Fatalf("expected SQL pool evicted, got sql=%d redis=%d", sqlCnt, rdsCnt)
	}

	mgr.CloseAll()
	sqlCnt, rdsCnt = mgr.Stats()
	if sqlCnt != 0 || rdsCnt != 0 {
		t.Fatalf("expected all pools cleared on CloseAll, got sql=%d redis=%d", sqlCnt, rdsCnt)
	}
}

func TestServiceLifecycleEvictsRedisPool(t *testing.T) {
	CloseAllPools()
	defer CloseAllPools()

	ln, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatalf("listen dummy redis: %v", err)
	}
	defer func() { _ = ln.Close() }()

	go func() {
		for {
			conn, err := ln.Accept()
			if err != nil {
				return
			}
			go func(c net.Conn) {
				defer func() { _ = c.Close() }()
				rd := bufio.NewReader(c)
				for {
					line, err := rd.ReadString('\n')
					if err != nil {
						return
					}
					if strings.HasPrefix(line, "*") {
						n, _ := strconv.Atoi(strings.TrimSpace(line[1:]))
						var cmd string
						for i := 0; i < n; i++ {
							szLine, err := rd.ReadString('\n')
							if err != nil {
								return
							}
							sz, _ := strconv.Atoi(strings.TrimPrefix(strings.TrimSpace(szLine), "$"))
							buf := make([]byte, sz+2)
							if _, err := rd.Read(buf); err != nil {
								return
							}
							if i == 0 {
								cmd = strings.ToUpper(string(buf[:sz]))
							}
						}
						switch cmd {
						case "HELLO":
							_, _ = c.Write([]byte("-ERR unknown command 'HELLO'\r\n"))
						case "PING":
							_, _ = c.Write([]byte("+PONG\r\n"))
						default:
							_, _ = c.Write([]byte("+OK\r\n"))
						}
					}
				}
			}(conn)
		}
	}()

	host, portStr, _ := net.SplitHostPort(ln.Addr().String())
	port, _ := strconv.Atoi(portStr)

	store := newMemStore()
	svc := NewService(store)
	ctx := context.Background()

	cfgRaw, _ := json.Marshal(RedisConfig{Mode: RedisModeSingle, Addresses: []string{net.JoinHostPort(host, strconv.Itoa(port))}, DB: 0})
	created, err := svc.Create(ctx, CreateRequest{
		Name:   "测试Redis连接池",
		Type:   TypeRedis,
		Config: cfgRaw,
	}, "admin")
	if err != nil {
		t.Fatalf("create redis datasource failed: %v", err)
	}

	// Acquire pool, then disable datasource -> pool must be evicted.
	if _, err := AcquireRedisPool(created); err != nil {
		t.Fatalf("AcquireRedisPool failed: %v", err)
	}
	if _, rdsCnt := DefaultPoolManager().Stats(); rdsCnt != 1 {
		t.Fatalf("expected 1 active Redis pool, got %d", rdsCnt)
	}

	if err := svc.UpdateStatus(ctx, created.ID, StatusDisabled, "admin"); err != nil {
		t.Fatalf("UpdateStatus failed: %v", err)
	}
	if _, rdsCnt := DefaultPoolManager().Stats(); rdsCnt != 0 {
		t.Fatalf("expected Redis pool evicted on disable, got %d", rdsCnt)
	}

	// Re-acquire pool, then delete datasource -> pool must be evicted.
	if _, err := AcquireRedisPool(created); err != nil {
		t.Fatalf("re-acquire Redis pool failed: %v", err)
	}
	if err := svc.Delete(ctx, created.ID); err != nil {
		t.Fatalf("Delete failed: %v", err)
	}
	if _, rdsCnt := DefaultPoolManager().Stats(); rdsCnt != 0 {
		t.Fatalf("expected Redis pool evicted on delete, got %d", rdsCnt)
	}
}
