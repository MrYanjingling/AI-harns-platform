package publishnode

import (
	"context"
	"io"
	"net/http"
	"strings"
	"sync"
	"time"

	"harns-platform/pkg/twin/logging"
	"harns-platform/pkg/twin/rttoken"
)

const (
	defaultMonitorInterval = 60 * time.Second
	defaultMonitorWorkers  = 5
	defaultProbeTimeout    = 5 * time.Second
)

// HealthMonitor periodically checks enabled publish nodes and persists their connection status.
type HealthMonitor struct {
	svc      *Service
	interval time.Duration
	workers  int
	client   *http.Client

	mu     sync.Mutex
	cancel context.CancelFunc
	done   chan struct{}
}

func NewHealthMonitor(svc *Service, interval time.Duration) *HealthMonitor {
	if interval <= 0 {
		interval = defaultMonitorInterval
	}
	return &HealthMonitor{
		svc:      svc,
		interval: interval,
		workers:  defaultMonitorWorkers,
		client:   &http.Client{Timeout: defaultProbeTimeout},
	}
}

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

func (m *HealthMonitor) Stop() {
	m.mu.Lock()
	cancel, done := m.cancel, m.done
	m.cancel, m.done = nil, nil
	m.mu.Unlock()
	if cancel != nil {
		cancel()
	}
	if done != nil {
		<-done
	}
}

func (m *HealthMonitor) CheckOnce(ctx context.Context) {
	if m.svc == nil || m.svc.store == nil {
		return
	}
	items, _, err := m.svc.store.List(ctx, ListQuery{Status: StatusEnabled})
	if err != nil {
		if ctx.Err() == nil {
			logging.ErrorS(err, "publish node monitor list targets failed")
		}
		return
	}
	if len(items) == 0 {
		return
	}
	sem := make(chan struct{}, m.workers)
	var wg sync.WaitGroup
	for _, item := range items {
		if ctx.Err() != nil {
			break
		}
		sem <- struct{}{}
		wg.Add(1)
		go func(item *Node) {
			defer wg.Done()
			defer func() { <-sem }()
			checkCtx, cancel := context.WithTimeout(ctx, defaultProbeTimeout)
			ok, probeErr := m.svc.probeNode(checkCtx, m.client, item)
			cancel()
			status := ConnectStatusFailed
			if ok {
				status = ConnectStatusOK
			}
			if updateErr := m.svc.UpdateConnectStatus(ctx, item.ID, status, time.Now().UTC()); updateErr != nil && ctx.Err() == nil {
				logging.ErrorS(updateErr, "publish node monitor update status failed", "id", item.ID, "name", item.Name)
			} else if !ok {
				reason := "连接检查失败"
				if probeErr != nil {
					reason = probeErr.Error()
				}
				logging.WarnS("publish node health check failed", "id", item.ID, "name", item.Name, "reason", reason)
			} else {
				logging.V(3).InfoS("publish node health check ok", "id", item.ID, "name", item.Name)
			}
		}(item)
	}
	wg.Wait()
}

func (s *Service) probeNode(ctx context.Context, client *http.Client, node *Node) (bool, error) {
	if node == nil {
		return false, nil
	}
	token, err := rttoken.Sign(node.RuntimeID, node.Secret)
	if err != nil {
		return false, err
	}
	base := strings.TrimRight(strings.TrimSpace(node.Endpoint), "/")
	if base == "" {
		return false, nil
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, base+"/api/v1/deploy/check", nil)
	if err != nil {
		return false, err
	}
	req.Header.Set(rttoken.HeaderName, token)
	if client == nil {
		client = &http.Client{Timeout: defaultProbeTimeout}
	}
	resp, err := client.Do(req)
	if err != nil {
		return false, err
	}
	defer func() { _ = resp.Body.Close() }()
	_, _ = io.Copy(io.Discard, io.LimitReader(resp.Body, 64*1024))
	return resp.StatusCode >= 200 && resp.StatusCode < 300, nil
}
