package datasource

import (
	"context"
	"encoding/json"
	"fmt"
	"net"
	"sync"
	"time"
)

const defaultTestTimeout = 8 * time.Second

// Provider defines the per-type plugin interface for a datasource protocol.
// Each datasource type (http, database, redis, websocket, mqtt, kafka,
// harnsGateway, harnsIot) implements Provider in its own file and registers
// itself into the global registry.
type Provider interface {
	// Type returns the datasource type identifier (e.g. "http", "database").
	Type() string
	// ValidateAndNormalize unmarshals rawConfig into the provider's typed struct,
	// validates fields, applies defaults, and returns the normalized dbType and JSON config.
	ValidateAndNormalize(dbType string, rawConfig json.RawMessage) (normalizedDBType string, normalizedConfig json.RawMessage, err error)
	// TestConnection verifies live connectivity using the provider's protocol.
	TestConnection(ctx context.Context, dbType string, config json.RawMessage) TestResult

	// Lifecycle hooks invoked by Service on CRUD state transitions.
	OnCreated(ctx context.Context, ds *Datasource) error
	OnUpdated(ctx context.Context, oldDS, newDS *Datasource) error
	OnStatusChanged(ctx context.Context, ds *Datasource, status int) error
	OnDeleted(ctx context.Context, ds *Datasource) error
}

// BaseProvider supplies no-op lifecycle hooks for providers that do not manage
// persistent background connections (such as HTTP or short-lived DB probes).
type BaseProvider struct{}

func (BaseProvider) OnCreated(_ context.Context, _ *Datasource) error              { return nil }
func (BaseProvider) OnUpdated(_ context.Context, _, _ *Datasource) error           { return nil }
func (BaseProvider) OnStatusChanged(_ context.Context, _ *Datasource, _ int) error { return nil }
func (BaseProvider) OnDeleted(_ context.Context, _ *Datasource) error              { return nil }

var (
	registryMu sync.RWMutex
	providers  = map[string]Provider{}
)

// RegisterProvider registers a datasource Provider by its Type().
func RegisterProvider(p Provider) {
	if p == nil || p.Type() == "" {
		return
	}
	registryMu.Lock()
	defer registryMu.Unlock()
	providers[p.Type()] = p
}

// GetProvider looks up a registered Provider by datasource type.
func GetProvider(dsType string) (Provider, bool) {
	registryMu.RLock()
	defer registryMu.RUnlock()
	p, ok := providers[dsType]
	return p, ok
}

// TestConnection dispatches connectivity testing to the registered Provider for dsType.
func TestConnection(ctx context.Context, dsType, dbType string, rawConfig json.RawMessage) TestResult {
	start := time.Now()
	p, ok := GetProvider(dsType)
	if !ok {
		return failResult(start, start, fmt.Sprintf("不支持的数据源类型: %s", dsType))
	}
	if len(rawConfig) == 0 || !json.Valid(rawConfig) {
		return failResult(start, start, "连接配置 config 必须是合法的 JSON")
	}
	testCtx, cancel := context.WithTimeout(ctx, defaultTestTimeout)
	defer cancel()
	return p.TestConnection(testCtx, dbType, rawConfig)
}

func okResult(start time.Time, msg string) TestResult {
	if msg == "" {
		msg = "连接成功"
	}
	return TestResult{
		Connected: true,
		Status:    ConnectStatusOK,
		LatencyMs: time.Since(start).Milliseconds(),
		Message:   msg,
		TestedAt:  start,
	}
}

func failResult(start, testedAt time.Time, msg string) TestResult {
	if len(msg) > 500 {
		msg = msg[:500]
	}
	return TestResult{
		Connected: false,
		Status:    ConnectStatusFailed,
		LatencyMs: time.Since(start).Milliseconds(),
		Message:   msg,
		TestedAt:  testedAt,
	}
}

func dialTCP(ctx context.Context, addr string) error {
	var d net.Dialer
	conn, err := d.DialContext(ctx, "tcp", addr)
	if err != nil {
		return err
	}
	_ = conn.Close()
	return nil
}
