package cache

import (
	"context"
	"sync"
	"time"

	"harns-platform/pkg/twin/logging"
	"harns-platform/pkg/twinruntime/store"
)

const defaultFlushInterval = 30 * time.Second

// VisitFlusher accumulates link visit counters in memory and batches SQL writes
// every 30 seconds so high-concurrency dashboard loads never contend on SQLite writes.
type VisitFlusher struct {
	st      *store.Store
	mu      sync.Mutex
	pending map[string]*store.VisitDelta
	stopCh  chan struct{}
	doneCh  chan struct{}
	started bool
}

func NewVisitFlusher(st *store.Store) *VisitFlusher {
	return &VisitFlusher{
		st:      st,
		pending: make(map[string]*store.VisitDelta),
	}
}

// Record increments the pending visit count for linkID in memory.
func (f *VisitFlusher) Record(linkID, clientIP string, at time.Time) {
	if linkID == "" {
		return
	}
	if at.IsZero() {
		at = time.Now().UTC()
	}
	f.mu.Lock()
	defer f.mu.Unlock()
	cur, ok := f.pending[linkID]
	if !ok {
		cur = &store.VisitDelta{LinkID: linkID}
		f.pending[linkID] = cur
	}
	cur.CountDelta++
	cur.LastVisitAt = at
	cur.LastVisitIP = clientIP
}

// FlushNow drains accumulated visit counts and writes them to SQLite/MySQL.
func (f *VisitFlusher) FlushNow(ctx context.Context) {
	f.mu.Lock()
	if len(f.pending) == 0 {
		f.mu.Unlock()
		return
	}
	batch := make([]store.VisitDelta, 0, len(f.pending))
	for _, d := range f.pending {
		batch = append(batch, *d)
	}
	f.pending = make(map[string]*store.VisitDelta)
	f.mu.Unlock()

	if err := f.st.FlushVisitDeltas(ctx, batch); err != nil {
		logging.WarnS("flush runtime publish link visit deltas failed", "err", err)
	}
}

// Start launches the periodic 30-second flush goroutine.
func (f *VisitFlusher) Start(ctx context.Context) {
	f.mu.Lock()
	if f.started {
		f.mu.Unlock()
		return
	}
	f.started = true
	f.stopCh = make(chan struct{})
	f.doneCh = make(chan struct{})
	stopCh := f.stopCh
	doneCh := f.doneCh
	f.mu.Unlock()

	go func() {
		defer close(doneCh)
		ticker := time.NewTicker(defaultFlushInterval)
		defer ticker.Stop()
		for {
			select {
			case <-ticker.C:
				flushCtx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
				f.FlushNow(flushCtx)
				cancel()
			case <-stopCh:
				flushCtx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
				f.FlushNow(flushCtx)
				cancel()
				return
			case <-ctx.Done():
				flushCtx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
				f.FlushNow(flushCtx)
				cancel()
				return
			}
		}
	}()
}

// Stop stops the background goroutine and flushes any remaining visit counts.
func (f *VisitFlusher) Stop() {
	f.mu.Lock()
	if !f.started {
		f.mu.Unlock()
		return
	}
	f.started = false
	close(f.stopCh)
	doneCh := f.doneCh
	f.mu.Unlock()
	<-doneCh
}
