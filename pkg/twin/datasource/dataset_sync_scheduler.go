package datasource

import (
	"context"
	"encoding/json"
	"sync"
	"time"

	"harns-platform/pkg/twin/logging"
)

const (
	defaultDatasetSyncInterval = 60 * time.Minute
	defaultDatasetSyncTimeout  = 2 * time.Minute
)

// DatasetSyncScheduler periodically synchronizes datasets for harnsGateway/harnsIot
// datasources that have autoSyncDataset enabled.
type DatasetSyncScheduler struct {
	svc      *Service
	interval time.Duration

	mu     sync.Mutex
	cancel context.CancelFunc
	done   chan struct{}
}

func NewDatasetSyncScheduler(svc *Service, interval time.Duration) *DatasetSyncScheduler {
	if interval <= 0 {
		interval = defaultDatasetSyncInterval
	}
	return &DatasetSyncScheduler{svc: svc, interval: interval}
}

func (s *DatasetSyncScheduler) Start(parent context.Context) {
	s.mu.Lock()
	if s.cancel != nil {
		s.mu.Unlock()
		return
	}
	ctx, cancel := context.WithCancel(parent)
	done := make(chan struct{})
	s.cancel = cancel
	s.done = done
	s.mu.Unlock()

	go func() {
		defer close(done)
		ticker := time.NewTicker(s.interval)
		defer ticker.Stop()
		for {
			select {
			case <-ctx.Done():
				return
			case <-ticker.C:
				s.RunOnce(ctx)
			}
		}
	}()
}

func (s *DatasetSyncScheduler) Stop() {
	s.mu.Lock()
	cancel := s.cancel
	done := s.done
	s.cancel = nil
	s.done = nil
	s.mu.Unlock()
	if cancel != nil {
		cancel()
	}
	if done != nil {
		<-done
	}
}

// RunOnce scans enabled harnsGateway/harnsIot/MQTT datasources and synchronizes those
// whose config has autoSyncDataset=true.
func (s *DatasetSyncScheduler) RunOnce(ctx context.Context) {
	if s.svc == nil || s.svc.store == nil {
		return
	}
	targets, err := s.svc.store.ListPollingTargets(ctx)
	if err != nil {
		if ctx.Err() == nil {
			logging.ErrorS(err, "dataset sync scheduler list targets failed")
		}
		return
	}
	mqttTargets, _, mqttErr := s.svc.store.List(ctx, ListQuery{Type: TypeMQTT, Status: "1"})
	if mqttErr != nil {
		if ctx.Err() == nil {
			logging.ErrorS(mqttErr, "dataset sync scheduler list MQTT targets failed")
		}
	} else {
		targets = append(targets, mqttTargets...)
	}
	for _, ds := range targets {
		if ctx.Err() != nil {
			return
		}
		if ds == nil || (ds.Type != TypeHarnsGateway && ds.Type != TypeHarnsIoT && ds.Type != TypeMQTT) {
			continue
		}
		if !autoSyncDatasetEnabled(ds.Config) {
			continue
		}
		if ds.LastConnectStatus != ConnectStatusOK {
			logging.V(1).InfoS("skip scheduled dataset sync because datasource is not connected",
				"id", ds.ID,
				"type", ds.Type,
				"lastConnectStatus", ds.LastConnectStatus,
			)
			continue
		}
		syncCtx, cancel := context.WithTimeout(ctx, defaultDatasetSyncTimeout)
		res, syncErr := s.svc.SyncDatasets(syncCtx, ds.ID, "system")
		cancel()
		if syncErr != nil {
			if ctx.Err() == nil {
				logging.WarnS("scheduled dataset sync failed", "id", ds.ID, "type", ds.Type, "err", syncErr)
			}
			continue
		}
		logging.InfoS("scheduled dataset sync succeeded",
			"id", ds.ID,
			"type", ds.Type,
			"synced", res.Synced,
			"created", res.Created,
			"updated", res.Updated,
		)
	}
}

func autoSyncDatasetEnabled(raw json.RawMessage) bool {
	if len(raw) == 0 {
		return false
	}
	var flag struct {
		AutoSyncDataset bool `json:"autoSyncDataset"`
	}
	if err := json.Unmarshal(raw, &flag); err != nil {
		return false
	}
	return flag.AutoSyncDataset
}
