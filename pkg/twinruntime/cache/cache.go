package cache

import (
	"context"
	"sort"
	"strings"
	"sync"
	"sync/atomic"

	"harns-platform/pkg/twin/bundle"
	"harns-platform/pkg/twinruntime/store"
)

// ReachableSceneMeta summarizes a reachable scene in an entry scene's closure.
type ReachableSceneMeta struct {
	ID       string `json:"id"`
	Name     string `json:"name"`
	Category string `json:"category"`
	Mode     string `json:"mode"`
}

// EntryClosure holds the precomputed transitive closure of reachable scenes,
// unioned dataset whitelist, and unioned reverse-control targets for an entry scene.
type EntryClosure struct {
	ReachableSet      map[string]bool
	ReachableMetas    []ReachableSceneMeta
	AllowedDatasets   map[string]bool
	ControlTargetsMap map[string][]bundle.ControlTarget // key: datasetId
}

// AllowsDataset reports whether datasetID may be executed or subscribed in this entry scene's session.
func (ec *EntryClosure) AllowsDataset(datasetID string) bool {
	if ec == nil {
		return false
	}
	return ec.AllowedDatasets[strings.TrimSpace(datasetID)]
}

// AllowsControl reports whether a reverse-control operation on datasetID (and optional variableNames)
// is permitted by this entry scene's transitive control target whitelist.
func (ec *EntryClosure) AllowsControl(datasetID string, variableNames []string, isRawMessage bool) bool {
	if ec == nil {
		return false
	}
	targets := ec.ControlTargetsMap[strings.TrimSpace(datasetID)]
	if len(targets) == 0 {
		return false
	}
	if isRawMessage || len(variableNames) == 0 {
		for _, ct := range targets {
			if ct.AllowAllVariables || ct.Transport == "http" || ct.Transport == "ws" {
				return true
			}
		}
		return false
	}
	for _, varName := range variableNames {
		matched := false
		for _, ct := range targets {
			if ct.AllowsVariable(varName) {
				matched = true
				break
			}
		}
		if !matched {
			return false
		}
	}
	return true
}

// IsControlTargetDataset reports whether datasetID is registered as an HTTP/gateway/ws control target.
func (ec *EntryClosure) IsControlTargetDataset(datasetID string) bool {
	if ec == nil {
		return false
	}
	return len(ec.ControlTargetsMap[strings.TrimSpace(datasetID)]) > 0
}

// HasHTTPControlTarget reports whether datasetID is registered specifically as an HTTP reverse-control query.
func (ec *EntryClosure) HasHTTPControlTarget(datasetID string) bool {
	if ec == nil {
		return false
	}
	for _, ct := range ec.ControlTargetsMap[strings.TrimSpace(datasetID)] {
		if ct.Transport == "http" {
			return true
		}
	}
	return false
}

type snapshot struct {
	scenesByID   map[string]*store.RuntimeScene
	closuresByID map[string]*EntryClosure
	linksByID    map[string]*store.PublishLink
	linksByCode  map[string]*store.PublishLink
}

// RuntimeCache maintains an atomic, zero-lock-contention in-memory snapshot of all
// runtime scenes, publish links, and BFS-computed reachable scene closures.
type RuntimeCache struct {
	st       *store.Store
	reloadMu sync.Mutex
	snap     atomic.Pointer[snapshot]
	visits   *VisitFlusher
}

func New(st *store.Store) *RuntimeCache {
	c := &RuntimeCache{
		st:     st,
		visits: NewVisitFlusher(st),
	}
	c.snap.Store(&snapshot{
		scenesByID:   make(map[string]*store.RuntimeScene),
		closuresByID: make(map[string]*EntryClosure),
		linksByID:    make(map[string]*store.PublishLink),
		linksByCode:  make(map[string]*store.PublishLink),
	})
	return c
}

// Reload reloads all scenes and links from SQLite/MySQL and atomically swaps the in-memory graph.
func (c *RuntimeCache) Reload(ctx context.Context) error {
	c.reloadMu.Lock()
	defer c.reloadMu.Unlock()

	scenes, err := c.st.ListAllScenesFull(ctx)
	if err != nil {
		return err
	}
	links, err := c.st.ListAllLinks(ctx)
	if err != nil {
		return err
	}

	scenesByID := make(map[string]*store.RuntimeScene, len(scenes))
	scenesByName := make(map[string]string, len(scenes))
	for _, sc := range scenes {
		scenesByID[sc.ID] = sc
		if name := strings.TrimSpace(sc.Name); name != "" {
			if _, exists := scenesByName[name]; !exists {
				scenesByName[name] = sc.ID
			}
		}
	}

	closuresByID := make(map[string]*EntryClosure, len(scenes))
	for _, sc := range scenes {
		closuresByID[sc.ID] = computeClosure(sc.ID, scenesByID, scenesByName)
	}

	linksByID := make(map[string]*store.PublishLink, len(links))
	linksByCode := make(map[string]*store.PublishLink, len(links))
	for _, l := range links {
		linksByID[l.ID] = l
		linksByCode[l.PublishCode] = l
	}

	c.snap.Store(&snapshot{
		scenesByID:   scenesByID,
		closuresByID: closuresByID,
		linksByID:    linksByID,
		linksByCode:  linksByCode,
	})
	return nil
}

func computeClosure(
	entryID string,
	scenesByID map[string]*store.RuntimeScene,
	scenesByName map[string]string,
) *EntryClosure {
	ec := &EntryClosure{
		ReachableSet:      make(map[string]bool),
		ReachableMetas:    make([]ReachableSceneMeta, 0),
		AllowedDatasets:   make(map[string]bool),
		ControlTargetsMap: make(map[string][]bundle.ControlTarget),
	}
	queue := []string{entryID}
	for len(queue) > 0 {
		curr := queue[0]
		queue = queue[1:]
		if ec.ReachableSet[curr] {
			continue
		}
		sc, exists := scenesByID[curr]
		if !exists {
			continue
		}
		ec.ReachableSet[curr] = true
		ec.ReachableMetas = append(ec.ReachableMetas, ReachableSceneMeta{
			ID:       sc.ID,
			Name:     sc.Name,
			Category: sc.Category,
			Mode:     sc.Mode,
		})
		for _, dsID := range sc.AllowedDatasetIDs {
			if trimmed := strings.TrimSpace(dsID); trimmed != "" {
				ec.AllowedDatasets[trimmed] = true
			}
		}
		for _, ct := range sc.AllowedControlTargets {
			dsID := strings.TrimSpace(ct.DatasetID)
			if dsID == "" {
				continue
			}
			ec.AllowedDatasets[dsID] = true
			ec.ControlTargetsMap[dsID] = append(ec.ControlTargetsMap[dsID], ct)
		}
		for _, rawRef := range sc.ReferencedSceneIDs {
			ref := strings.TrimSpace(rawRef)
			if ref == "" {
				continue
			}
			if _, ok := scenesByID[ref]; !ok {
				if byName, okName := scenesByName[ref]; okName {
					ref = byName
				}
			}
			if !ec.ReachableSet[ref] {
				queue = append(queue, ref)
			}
		}
	}
	sort.Slice(ec.ReachableMetas, func(i, j int) bool {
		return ec.ReachableMetas[i].ID < ec.ReachableMetas[j].ID
	})
	return ec
}

func (c *RuntimeCache) GetLinkByCode(publishCode string) *store.PublishLink {
	return c.snap.Load().linksByCode[strings.TrimSpace(publishCode)]
}

func (c *RuntimeCache) GetLinkByID(linkID string) *store.PublishLink {
	return c.snap.Load().linksByID[strings.TrimSpace(linkID)]
}

func (c *RuntimeCache) GetScene(sceneID string) *store.RuntimeScene {
	return c.snap.Load().scenesByID[strings.TrimSpace(sceneID)]
}

// ResolveSceneByIDOrName finds a scene inside an entry closure by ID or exact Name.
func (c *RuntimeCache) ResolveSceneByIDOrName(entrySceneID, targetIDOrName string) (*store.RuntimeScene, bool) {
	s := c.snap.Load()
	closure := s.closuresByID[strings.TrimSpace(entrySceneID)]
	if closure == nil {
		return nil, false
	}
	key := strings.TrimSpace(targetIDOrName)
	if closure.ReachableSet[key] {
		sc := s.scenesByID[key]
		return sc, sc != nil
	}
	for id := range closure.ReachableSet {
		if sc := s.scenesByID[id]; sc != nil && sc.Name == key {
			return sc, true
		}
	}
	return nil, false
}

func (c *RuntimeCache) GetClosure(entrySceneID string) *EntryClosure {
	return c.snap.Load().closuresByID[strings.TrimSpace(entrySceneID)]
}

func (c *RuntimeCache) Visits() *VisitFlusher {
	return c.visits
}
