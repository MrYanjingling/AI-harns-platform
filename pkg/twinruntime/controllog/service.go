package controllog

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"strings"
	"sync"
	"time"

	"harns-platform/pkg/twin/apis"
	"harns-platform/pkg/twin/apis/response"
	"harns-platform/pkg/twin/dataset"
	"harns-platform/pkg/twinruntime/store"
)

type RecordInput struct {
	SceneID      string
	DatasetID    string
	Actions      []dataset.ControlActionItem
	ResultStatus string
	ErrorMessage string
	LinkID       string
	SessionID    string
	ClientIP     string
	UserAgent    string
	DurationMs   int64
}

type Service struct {
	store *store.Store
	mu    sync.RWMutex
	subs  map[chan *store.ControlLog]struct{}
}

func NewService(st *store.Store) *Service {
	return &Service{store: st, subs: make(map[chan *store.ControlLog]struct{})}
}

func (s *Service) Subscribe() (<-chan *store.ControlLog, func()) {
	ch := make(chan *store.ControlLog, 128)
	s.mu.Lock()
	s.subs[ch] = struct{}{}
	s.mu.Unlock()
	return ch, func() {
		s.mu.Lock()
		if _, ok := s.subs[ch]; ok {
			delete(s.subs, ch)
			close(ch)
		}
		s.mu.Unlock()
	}
}

func (s *Service) broadcast(item *store.ControlLog) {
	if item == nil {
		return
	}
	s.mu.RLock()
	defer s.mu.RUnlock()
	for ch := range s.subs {
		select {
		case ch <- item:
		default:
		}
	}
}

func (s *Service) BatchCreate(ctx context.Context, logs []*store.ControlLog) (int, error) {
	if s == nil || s.store == nil {
		return 0, nil
	}
	now := time.Now().UTC()
	for _, item := range logs {
		if item == nil {
			continue
		}
		if strings.TrimSpace(item.ID) == "" {
			item.ID = apis.NewID()
		}
		if item.CreatedTime.IsZero() {
			item.CreatedTime = now
		}
	}
	n, err := s.store.BatchCreateControlLogs(ctx, logs)
	if err != nil {
		return n, err
	}
	for _, item := range logs {
		s.broadcast(item)
	}
	return n, nil
}

func (s *Service) List(ctx context.Context, q store.ControlLogListQuery) ([]*store.ControlLog, int64, error) {
	if s == nil || s.store == nil {
		return []*store.ControlLog{}, 0, nil
	}
	return s.store.ListControlLogs(ctx, q)
}

func (s *Service) DeleteBefore(ctx context.Context, cutoff time.Time) (int64, error) {
	if s == nil || s.store == nil {
		return 0, nil
	}
	return s.store.DeleteControlLogsBefore(ctx, cutoff)
}

func (s *Service) Record(ctx context.Context, in RecordInput) {
	if s == nil || s.store == nil {
		return
	}
	if strings.TrimSpace(in.DatasetID) == "" {
		return
	}
	db := s.store.DB()
	sceneName := lookupName(ctx, db, "SELECT name FROM runtime_scene WHERE id = ?", in.SceneID)
	var dsID, dsName, dtName string
	_ = db.QueryRowContext(ctx,
		`SELECT COALESCE(dt.datasource_id, ''), COALESCE(ds.name, ''), COALESCE(dt.name, '')
		 FROM dataset dt LEFT JOIN datasource ds ON ds.id = dt.datasource_id WHERE dt.id = ?`,
		in.DatasetID,
	).Scan(&dsID, &dsName, &dtName)
	linkName := ""
	if strings.TrimSpace(in.LinkID) != "" {
		linkName = lookupName(ctx, db, "SELECT name FROM runtime_publish_link WHERE id = ?", in.LinkID)
	}
	fieldNames := map[string]string{}
	if rows, err := db.QueryContext(ctx, "SELECT field_key, field_name FROM dataset_field WHERE dataset_id = ?", in.DatasetID); err == nil {
		for rows.Next() {
			var k, n string
			if rows.Scan(&k, &n) == nil && strings.TrimSpace(k) != "" {
				fieldNames[k] = n
			}
		}
		_ = rows.Close()
	}
	actions := make([]map[string]any, 0, len(in.Actions))
	propSeen := map[string]struct{}{}
	targetSeen := map[string]struct{}{}
	props := make([]string, 0, len(in.Actions))
	targets := make([]string, 0, len(in.Actions))
	for _, act := range in.Actions {
		rawName := strings.TrimSpace(act.Name)
		propertyKey := strings.TrimPrefix(rawName, "point@")
		propertyName := fieldNames[propertyKey]
		if propertyName == "" {
			propertyName = propertyKey
		}
		targetName := propertyName
		if targetName == "" {
			targetName = rawName
		}
		actions = append(actions, map[string]any{
			"propertyKey": propertyKey, "propertyName": propertyName,
			"targetKey": rawName, "targetName": targetName,
			"actionType": "set", "value": act.Value,
		})
		if propertyName != "" {
			if _, ok := propSeen[propertyName]; !ok {
				propSeen[propertyName] = struct{}{}
				props = append(props, propertyName)
			}
		}
		if targetName != "" {
			if _, ok := targetSeen[targetName]; !ok {
				targetSeen[targetName] = struct{}{}
				targets = append(targets, targetName)
			}
		}
	}
	actionsRaw, _ := json.Marshal(actions)
	status := strings.TrimSpace(in.ResultStatus)
	if status == "" {
		status = "success"
	}
	item := &store.ControlLog{
		SceneID: in.SceneID, SceneName: sceneName,
		DatasourceID: dsID, DatasourceName: dsName,
		DatasetID: in.DatasetID, DatasetName: dtName,
		ActionCount: len(actions), PropertySummary: truncate(strings.Join(props, ", "), 512),
		TargetSummary: truncate(strings.Join(targets, ", "), 512),
		Actions:       json.RawMessage(actionsRaw), ResultStatus: status,
		ErrorMessage: truncate(in.ErrorMessage, 1024), LinkID: in.LinkID, LinkName: linkName,
		SessionID: in.SessionID, ClientIP: in.ClientIP, UserAgent: truncate(in.UserAgent, 512),
		DurationMs: in.DurationMs,
	}
	_, _ = s.BatchCreate(ctx, []*store.ControlLog{item})
}

func StatusForError(err error) string {
	if err == nil {
		return "success"
	}
	var apiErr *response.APIError
	if errors.As(err, &apiErr) && (apiErr.HTTPStatus == 403 || apiErr.Code == response.ErrCodeForbidden) {
		return "denied"
	}
	return "failed"
}

func ErrorMessage(err error) string {
	if err == nil {
		return ""
	}
	return err.Error()
}

func lookupName(ctx context.Context, db *sql.DB, query, id string) string {
	if strings.TrimSpace(id) == "" {
		return ""
	}
	var name string
	if err := db.QueryRowContext(ctx, query, id).Scan(&name); err != nil {
		return ""
	}
	return name
}

func truncate(value string, max int) string {
	runes := []rune(value)
	if len(runes) <= max {
		return value
	}
	return string(runes[:max])
}
