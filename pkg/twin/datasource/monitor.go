package datasource

import (
	"context"
	"strings"
	"sync"
	"time"

	"harns-platform/pkg/twin/logging"
)

const (
	defaultPollInterval   = 60 * time.Second
	defaultPollWorkers    = 5
	defaultSingleCheckMax = 8 * time.Second
)

// HealthMonitor periodically polls enabled HTTP and Database datasources
// and persists their latest connection status.
type HealthMonitor struct {
	store    Store
	interval time.Duration
	workers  int

	mu     sync.Mutex
	cancel context.CancelFunc
	done   chan struct{}
}

func NewHealthMonitor(store Store, interval time.Duration) *HealthMonitor {
	if interval <= 0 {
		interval = defaultPollInterval
	}
	return &HealthMonitor{
		store:    store,
		interval: interval,
		workers:  defaultPollWorkers,
	}
}

// Start launches the background health-polling goroutine.
func (m *HealthMonitor) Start(parent context.Context) {
	m.mu.Lock()
	defer m.mu.Unlock()
	if m.cancel != nil {
		return
	}
	ctx, cancel := context.WithCancel(parent)
	m.cancel = cancel
	m.done = make(chan struct{})

	go func() {
		defer close(m.done)
		// Run an initial check shortly after startup.
		timer := time.NewTimer(5 * time.Second)
		defer timer.Stop()

		select {
		case <-ctx.Done():
			return
		case <-timer.C:
			m.CheckOnce(ctx)
		}

		ticker := time.NewTicker(m.interval)
		defer ticker.Stop()

		for {
			select {
			case <-ctx.Done():
				return
			case <-ticker.C:
				m.CheckOnce(ctx)
			}
		}
	}()
}

// Stop gracefully stops the background polling loop.
func (m *HealthMonitor) Stop() {
	m.mu.Lock()
	cancel := m.cancel
	done := m.done
	m.cancel = nil
	m.done = nil
	m.mu.Unlock()

	if cancel != nil {
		cancel()
	}
	if done != nil {
		<-done
	}
}

// CheckOnce scans all enabled HTTP & Database datasources and updates their connection status.
func (m *HealthMonitor) CheckOnce(ctx context.Context) {
	targets, err := m.store.ListPollingTargets(ctx)
	if err != nil {
		if ctx.Err() == nil {
			logging.ErrorS(err, "datasource monitor list polling targets failed")
		}
		return
	}
	if len(targets) == 0 {
		return
	}
	logging.V(3).InfoS("datasource monitor polling cycle started", "count", len(targets))

	sem := make(chan struct{}, m.workers)
	var wg sync.WaitGroup
	for _, ds := range targets {
		if ctx.Err() != nil {
			break
		}
		sem <- struct{}{}
		wg.Add(1)
		go func(item *Datasource) {
			defer wg.Done()
			defer func() { <-sem }()

			checkCtx, cancel := context.WithTimeout(ctx, defaultSingleCheckMax)
			res := TestConnection(checkCtx, item.Type, item.DBType, item.Config)
			cancel()

			if item.Type == TypeHarnsGateway && strings.TrimSpace(res.gatewayID) != "" {
				if uerr := persistHarnsGatewayID(ctx, m.store, item.ID, item.Config, res.gatewayID); uerr != nil && ctx.Err() == nil {
					logging.ErrorS(uerr, "datasource monitor update gatewayId failed", "id", item.ID, "name", item.Name)
				}
			}
			errMsg := ""
			if !res.Connected {
				errMsg = res.Message
			}
			if uerr := m.store.UpdateConnectStatus(ctx, item.ID, res.Status, errMsg, res.TestedAt); uerr != nil && ctx.Err() == nil {
				logging.ErrorS(uerr, "datasource monitor update status failed", "id", item.ID, "name", item.Name)
			} else if !res.Connected {
				logging.WarnS("datasource health check failed", "id", item.ID, "name", item.Name, "type", item.Type, "reason", res.Message)
			} else {
				logging.V(3).InfoS("datasource health check ok", "id", item.ID, "name", item.Name, "type", item.Type, "latencyMs", res.LatencyMs)
			}
		}(ds)
	}
	wg.Wait()
}
