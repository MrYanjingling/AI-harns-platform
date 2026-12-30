package datasource

import (
	"context"
	"encoding/json"
	"strings"
	"time"

	"github.com/oklog/ulid/v2"

	"harns-platform/pkg/twin/apis"
	"harns-platform/pkg/twin/apis/response"
	"harns-platform/pkg/twin/logging"
	"harns-platform/pkg/twin/validation"
)

// DatasetSyncFunc synchronizes external channels/tables of a datasource into local datasets.
type DatasetSyncFunc func(ctx context.Context, ds *Datasource, operator string) (SyncResult, error)

// Service orchestrates datasource CRUD, structured logging, localized validation,
// and dispatches per-type validation, connectivity testing, and lifecycle hooks
// to the registered Provider for each datasource type.
type Service struct {
	store         Store
	datasetSyncer DatasetSyncFunc
}

func NewService(store Store) *Service {
	return &Service{store: store}
}

// SetDatasetSyncer wires the dataset synchronization callback (e.g. harnsGateway collections).
func (s *Service) SetDatasetSyncer(fn DatasetSyncFunc) {
	s.datasetSyncer = fn
}

func (s *Service) List(ctx context.Context, q ListQuery) (apis.PageResult[*Datasource], error) {
	defer logging.Trace("datasource.List", "type", q.Type, "keyword", q.Keyword)()
	q.NormalizeOrAll()
	if q.Type != "" && !IsValidType(q.Type) {
		return apis.PageResult[*Datasource]{}, validation.New([]validation.FieldIssue{
			{Field: "type", MsgID: "validate.datasource_type_invalid"},
		})
	}
	items, total, err := s.store.List(ctx, q)
	if err != nil {
		logging.ErrorS(err, "list datasources failed", "type", q.Type)
		return apis.PageResult[*Datasource]{}, err
	}
	return *apis.NewPageResult(items, total, q.PageQuery), nil
}

func (s *Service) GetByID(ctx context.Context, id string) (*Datasource, error) {
	defer logging.Trace("datasource.GetByID", "id", id)()
	if strings.TrimSpace(id) == "" {
		return nil, response.ErrBadRequestI18n("datasource.id_required")
	}
	return s.store.GetByID(ctx, id)
}

func (s *Service) Create(ctx context.Context, req CreateRequest, operator string) (*Datasource, error) {
	defer logging.Trace("datasource.Create", "name", req.Name, "type", req.Type, "operator", operator)()

	issues := make([]validation.FieldIssue, 0)
	name := strings.TrimSpace(req.Name)
	if name == "" {
		issues = append(issues, validation.FieldIssue{Field: "name", MsgID: "validate.datasource_name_required"})
	}
	dsType := strings.TrimSpace(req.Type)
	provider, ok := GetProvider(dsType)
	if !ok {
		issues = append(issues, validation.FieldIssue{Field: "type", MsgID: "validate.datasource_type_invalid"})
	}
	status := StatusEnabled
	if req.Status != nil {
		if *req.Status != StatusDisabled && *req.Status != StatusEnabled {
			issues = append(issues, validation.FieldIssue{Field: "status", MsgID: "validate.datasource_status_invalid"})
		} else {
			status = *req.Status
		}
	}
	cfg := req.Config
	if len(cfg) == 0 {
		cfg = json.RawMessage(`{}`)
	}
	if !json.Valid(cfg) {
		issues = append(issues, validation.FieldIssue{Field: "config", MsgID: "validate.datasource_config_invalid"})
	}
	if err := validation.New(issues); err != nil {
		return nil, err
	}

	// 按 type 委派给对应 Provider 反序列化强类型 Config、校验并补齐默认值
	dbType, normalizedCfg, err := provider.ValidateAndNormalize(req.DBType, cfg)
	if err != nil {
		return nil, err
	}

	// 创建时实时测试数据源能否连通，未通过则拒绝创建
	testCtx, cancel := context.WithTimeout(ctx, defaultTestTimeout)
	testRes := provider.TestConnection(testCtx, dbType, normalizedCfg)
	cancel()
	if !testRes.Connected {
		logging.WarnS("datasource create rejected: connection test failed",
			"name", name, "type", dsType, "reason", testRes.Message)
		return nil, response.ErrBadRequestI18n("datasource.connect_failed", testRes.Message)
	}
	if dsType == TypeHarnsGateway && strings.TrimSpace(testRes.gatewayID) != "" {
		if updatedCfg, changed := mergeHarnsGatewayID(normalizedCfg, testRes.gatewayID); changed {
			normalizedCfg = updatedCfg
		}
	}

	id := strings.TrimSpace(req.ID)
	if id == "" {
		id = ulid.Make().String()
	} else if _, err := s.store.GetByID(ctx, id); err == nil {
		return nil, response.ErrConflict("数据源 ID 已存在")
	}

	now := testRes.TestedAt
	ds := &Datasource{
		ID:                id,
		Name:              name,
		Type:              dsType,
		DBType:            dbType,
		Status:            status,
		Config:            normalizedCfg,
		LastConnectStatus: ConnectStatusOK,
		LastConnectError:  "",
		LastConnectTime:   &now,
		Description:       strings.TrimSpace(req.Description),
		CreatedBy:         operator,
		UpdatedBy:         operator,
	}
	if err := s.store.Create(ctx, ds); err != nil {
		logging.ErrorS(err, "create datasource failed", "name", ds.Name, "type", ds.Type)
		return nil, err
	}

	created, err := s.store.GetByID(ctx, ds.ID)
	if err != nil {
		return nil, err
	}
	if hookErr := provider.OnCreated(ctx, created); hookErr != nil {
		logging.ErrorS(hookErr, "datasource OnCreated hook failed", "id", created.ID, "type", created.Type)
	}
	s.maybeAutoSyncDatasets(ctx, created, operator)
	logging.InfoS("datasource created", "id", created.ID, "name", created.Name, "type", created.Type, "operator", operator)
	return created, nil
}

func (s *Service) Update(ctx context.Context, id string, req UpdateRequest, operator string) (*Datasource, error) {
	defer logging.Trace("datasource.Update", "id", id, "operator", operator)()

	existing, err := s.store.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}
	oldCopy := *existing

	issues := make([]validation.FieldIssue, 0)
	needRetest := false
	if req.Name != nil {
		name := strings.TrimSpace(*req.Name)
		if name == "" {
			issues = append(issues, validation.FieldIssue{Field: "name", MsgID: "validate.datasource_name_required"})
		} else {
			existing.Name = name
		}
	}
	if req.Type != nil {
		t := strings.TrimSpace(*req.Type)
		if t != "" && t != existing.Type {
			issues = append(issues, validation.FieldIssue{Field: "type", MsgID: "validate.datasource_type_immutable"})
		}
	}
	if req.DBType != nil {
		dt := strings.ToLower(strings.TrimSpace(*req.DBType))
		if dt != existing.DBType {
			needRetest = true
		}
		existing.DBType = dt
	}
	if req.Status != nil {
		if *req.Status != StatusDisabled && *req.Status != StatusEnabled {
			issues = append(issues, validation.FieldIssue{Field: "status", MsgID: "validate.datasource_status_invalid"})
		} else {
			existing.Status = *req.Status
		}
	}
	if len(req.Config) > 0 {
		if !json.Valid(req.Config) {
			issues = append(issues, validation.FieldIssue{Field: "config", MsgID: "validate.datasource_config_invalid"})
		} else {
			cfgToUse := PreserveTLSClientKey(oldCopy.Config, req.Config)
			if existing.Type == TypeHarnsGateway {
				cfgToUse = preserveHarnsGatewayID(cfgToUse, oldCopy.Config)
			}
			existing.Config = cfgToUse
			needRetest = true
		}
	}
	if req.Description != nil {
		existing.Description = strings.TrimSpace(*req.Description)
	}
	if err := validation.New(issues); err != nil {
		return nil, err
	}

	provider, ok := GetProvider(existing.Type)
	if !ok {
		return nil, validation.New([]validation.FieldIssue{
			{Field: "type", MsgID: "validate.datasource_type_invalid"},
		})
	}

	if needRetest {
		dbType, normalizedCfg, err := provider.ValidateAndNormalize(existing.DBType, existing.Config)
		if err != nil {
			return nil, err
		}
		existing.DBType = dbType
		existing.Config = normalizedCfg

		testCtx, cancel := context.WithTimeout(ctx, defaultTestTimeout)
		testRes := provider.TestConnection(testCtx, existing.DBType, existing.Config)
		cancel()
		if !testRes.Connected {
			logging.WarnS("datasource update rejected: connection test failed",
				"id", id, "type", existing.Type, "reason", testRes.Message)
			return nil, response.ErrBadRequestI18n("datasource.connect_failed", testRes.Message)
		}
		if existing.Type == TypeHarnsGateway && strings.TrimSpace(testRes.gatewayID) != "" {
			if updatedCfg, changed := mergeHarnsGatewayID(existing.Config, testRes.gatewayID); changed {
				existing.Config = updatedCfg
			}
		}
		now := testRes.TestedAt
		existing.LastConnectStatus = ConnectStatusOK
		existing.LastConnectError = ""
		existing.LastConnectTime = &now
	}

	existing.UpdatedBy = operator
	if err := s.store.Update(ctx, existing); err != nil {
		logging.ErrorS(err, "update datasource failed", "id", id)
		return nil, err
	}
	updated, err := s.store.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}
	if hookErr := provider.OnUpdated(ctx, &oldCopy, updated); hookErr != nil {
		logging.ErrorS(hookErr, "datasource OnUpdated hook failed", "id", id, "type", updated.Type)
	}
	s.maybeAutoSyncDatasets(ctx, updated, operator)
	logging.InfoS("datasource updated", "id", id, "type", updated.Type, "operator", operator)
	return updated, nil
}

func (s *Service) UpdateStatus(ctx context.Context, id string, status int, operator string) error {
	defer logging.Trace("datasource.UpdateStatus", "id", id, "status", status, "operator", operator)()
	if status != StatusDisabled && status != StatusEnabled {
		return validation.New([]validation.FieldIssue{
			{Field: "status", MsgID: "validate.datasource_status_invalid"},
		})
	}
	ds, err := s.store.GetByID(ctx, id)
	if err != nil {
		return err
	}
	if err := s.store.UpdateStatus(ctx, id, status, operator); err != nil {
		return err
	}
	if provider, ok := GetProvider(ds.Type); ok {
		if hookErr := provider.OnStatusChanged(ctx, ds, status); hookErr != nil {
			logging.ErrorS(hookErr, "datasource OnStatusChanged hook failed", "id", id, "type", ds.Type)
		}
	}
	logging.InfoS("datasource status updated", "id", id, "status", status, "operator", operator)
	return nil
}

func (s *Service) Delete(ctx context.Context, id string) error {
	defer logging.Trace("datasource.Delete", "id", id)()
	ds, err := s.store.GetByID(ctx, id)
	if err != nil {
		return err
	}
	cnt, err := s.store.CountDatasetsByDatasource(ctx, id)
	if err != nil {
		return err
	}
	if cnt > 0 {
		return response.ErrConflictI18n("datasource.has_datasets", cnt)
	}
	if err := s.store.Delete(ctx, id); err != nil {
		return err
	}
	if provider, ok := GetProvider(ds.Type); ok {
		if hookErr := provider.OnDeleted(ctx, ds); hookErr != nil {
			logging.ErrorS(hookErr, "datasource OnDeleted hook failed", "id", id, "type", ds.Type)
		}
	}
	logging.InfoS("datasource deleted", "id", id, "type", ds.Type)
	return nil
}

// TestByConfig tests a transient datasource configuration without saving.
func (s *Service) TestByConfig(ctx context.Context, req TestRequest) (TestResult, error) {
	defer logging.Trace("datasource.TestByConfig", "type", req.Type)()
	if id := strings.TrimSpace(req.ID); id != "" {
		if existing, err := s.store.GetByID(ctx, id); err == nil && existing != nil {
			req.Config = PreserveTLSClientKey(existing.Config, req.Config)
		}
	}
	dsType := strings.TrimSpace(req.Type)
	provider, ok := GetProvider(dsType)
	if !ok {
		return TestResult{}, validation.New([]validation.FieldIssue{
			{Field: "type", MsgID: "validate.datasource_type_invalid"},
		})
	}
	dbType, normalizedCfg, err := provider.ValidateAndNormalize(req.DBType, req.Config)
	if err != nil {
		return TestResult{}, err
	}
	testCtx, cancel := context.WithTimeout(ctx, defaultTestTimeout)
	defer cancel()
	return provider.TestConnection(testCtx, dbType, normalizedCfg), nil
}

// TestByID tests a persisted datasource and writes the latest connection status back to DB.
func (s *Service) TestByID(ctx context.Context, id string) (TestResult, error) {
	defer logging.Trace("datasource.TestByID", "id", id)()
	ds, err := s.store.GetByID(ctx, id)
	if err != nil {
		return TestResult{}, err
	}
	res := TestConnection(ctx, ds.Type, ds.DBType, ds.Config)
	if ds.Type == TypeHarnsGateway && strings.TrimSpace(res.gatewayID) != "" {
		if uerr := persistHarnsGatewayID(ctx, s.store, ds.ID, ds.Config, res.gatewayID); uerr != nil {
			logging.ErrorS(uerr, "persist harnsGateway gatewayId failed", "id", ds.ID)
		}
	}
	errMsg := ""
	if !res.Connected {
		errMsg = res.Message
	}
	if uerr := s.store.UpdateConnectStatus(ctx, ds.ID, res.Status, errMsg, res.TestedAt); uerr != nil {
		logging.ErrorS(uerr, "persist datasource connect status failed", "id", ds.ID)
	}
	logging.V(2).InfoS("datasource tested", "id", ds.ID, "type", ds.Type, "connected", res.Connected, "latencyMs", res.LatencyMs)
	return res, nil
}

// RecordConnectResult updates a datasource's last connection status (used by dataset execution & monitor).
func (s *Service) RecordConnectResult(ctx context.Context, id string, ok bool, errMsg string) {
	status := ConnectStatusOK
	if !ok {
		status = ConnectStatusFailed
	}
	if err := s.store.UpdateConnectStatus(ctx, id, status, errMsg, time.Now()); err != nil {
		logging.ErrorS(err, "record datasource connect result failed", "id", id)
	}
}

// SyncDatasets manually triggers dataset synchronization for supported datasources.
func (s *Service) SyncDatasets(ctx context.Context, id, operator string) (SyncResult, error) {
	defer logging.Trace("datasource.SyncDatasets", "id", id, "operator", operator)()
	ds, err := s.store.GetByID(ctx, id)
	if err != nil {
		return SyncResult{}, err
	}
	if (ds.Type != TypeHarnsGateway && ds.Type != TypeHarnsIoT && ds.Type != TypeMQTT) || s.datasetSyncer == nil {
		return SyncResult{}, response.ErrBadRequestI18n("datasource.sync_not_supported")
	}
	res, err := s.datasetSyncer(ctx, ds, operator)
	if err != nil {
		logging.ErrorS(err, "sync datasets failed", "id", ds.ID, "type", ds.Type)
		return SyncResult{}, err
	}
	logging.InfoS("datasource datasets synced", "id", ds.ID, "type", ds.Type, "synced", res.Synced, "created", res.Created, "updated", res.Updated)
	return res, nil
}

func (s *Service) maybeAutoSyncDatasets(ctx context.Context, ds *Datasource, operator string) {
	if s.datasetSyncer == nil || ds == nil || (ds.Type != TypeHarnsGateway && ds.Type != TypeHarnsIoT) {
		return
	}
	var flag struct {
		AutoSyncDataset bool `json:"autoSyncDataset"`
	}
	if err := json.Unmarshal(ds.Config, &flag); err != nil || !flag.AutoSyncDataset {
		return
	}
	res, err := s.datasetSyncer(ctx, ds, operator)
	if err != nil {
		logging.WarnS("auto sync datasets failed", "id", ds.ID, "type", ds.Type, "err", err)
		return
	}
	logging.InfoS("auto synced datasets", "id", ds.ID, "type", ds.Type, "synced", res.Synced, "created", res.Created, "updated", res.Updated)
}

// mergeHarnsGatewayID updates the hidden gatewayId key in a harnsGateway config
// while preserving all other JSON keys. It reports whether the config changed.
func mergeHarnsGatewayID(raw json.RawMessage, gatewayID string) (json.RawMessage, bool) {
	gatewayID = strings.TrimSpace(gatewayID)
	if gatewayID == "" {
		return raw, false
	}
	var obj map[string]json.RawMessage
	if err := json.Unmarshal(raw, &obj); err != nil || obj == nil {
		return raw, false
	}
	var existing string
	if idRaw, ok := obj["gatewayId"]; ok {
		_ = json.Unmarshal(idRaw, &existing)
	}
	if strings.TrimSpace(existing) == gatewayID {
		return raw, false
	}
	idRaw, err := json.Marshal(gatewayID)
	if err != nil {
		return raw, false
	}
	obj["gatewayId"] = idRaw
	out, err := json.Marshal(obj)
	if err != nil {
		return raw, false
	}
	return out, true
}

// preserveHarnsGatewayID keeps the stored gatewayId when an update payload does
// not explicitly provide one (the create/edit form never exposes this field).
func preserveHarnsGatewayID(newCfg, oldCfg json.RawMessage) json.RawMessage {
	var oldObj map[string]json.RawMessage
	if err := json.Unmarshal(oldCfg, &oldObj); err != nil || oldObj == nil {
		return newCfg
	}
	oldID, ok := oldObj["gatewayId"]
	if !ok {
		return newCfg
	}
	var oldIDStr string
	if err := json.Unmarshal(oldID, &oldIDStr); err != nil || strings.TrimSpace(oldIDStr) == "" {
		return newCfg
	}
	var newObj map[string]json.RawMessage
	if err := json.Unmarshal(newCfg, &newObj); err != nil || newObj == nil {
		return newCfg
	}
	if existing, exists := newObj["gatewayId"]; exists {
		var s string
		if json.Unmarshal(existing, &s) == nil && strings.TrimSpace(s) != "" {
			return newCfg
		}
	}
	newObj["gatewayId"] = oldID
	out, err := json.Marshal(newObj)
	if err != nil {
		return newCfg
	}
	return out
}

func persistHarnsGatewayID(ctx context.Context, store Store, id string, raw json.RawMessage, gatewayID string) error {
	updated, changed := mergeHarnsGatewayID(raw, gatewayID)
	if !changed {
		return nil
	}
	if err := store.UpdateConfig(ctx, id, updated); err != nil {
		return err
	}
	logging.InfoS("harnsGateway gatewayId updated", "id", id, "gatewayId", strings.TrimSpace(gatewayID))
	return nil
}
