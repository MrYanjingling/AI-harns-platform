package dataset

import (
	"context"
	"encoding/json"
	"strings"
	"sync/atomic"
	"time"

	"github.com/oklog/ulid/v2"

	"harns-platform/pkg/twin/apis"
	"harns-platform/pkg/twin/apis/response"
	"harns-platform/pkg/twin/datasource"
	"harns-platform/pkg/twin/hgtoken"
	"harns-platform/pkg/twin/logging"
	"harns-platform/pkg/twin/validation"
)

// DatasourceProvider abstracts the datasource lookup & status feedback needed by Dataset Service.
type DatasourceProvider interface {
	GetByID(ctx context.Context, id string) (*datasource.Datasource, error)
	RecordConnectResult(ctx context.Context, id string, ok bool, errMsg string)
}

// Service orchestrates dataset CRUD, structured logging, localized validation,
// and query test/preview execution.
type Service struct {
	store Store
	dsSvc DatasourceProvider
}

func NewService(store Store, dsSvc DatasourceProvider) *Service {
	return &Service{store: store, dsSvc: dsSvc}
}

// hgSigner is set once at startup and shared by the dataset service and the
// Harns Gateway executor, which are registered globally.
var hgSigner atomic.Pointer[hgtoken.Signer]

// SetHarnsGatewaySigner wires the token signer used for Harns Gateway calls.
func SetHarnsGatewaySigner(signer *hgtoken.Signer) {
	hgSigner.Store(signer)
}

func currentHarnsGatewaySigner() *hgtoken.Signer {
	return hgSigner.Load()
}

func (s *Service) List(ctx context.Context, q ListQuery) (apis.PageResult[*Dataset], error) {
	defer logging.Trace("dataset.List", "datasourceId", q.DatasourceID, "type", q.Type)()
	q.NormalizeOrAll()
	if q.Type != "" && !datasource.IsValidType(q.Type) {
		return apis.PageResult[*Dataset]{}, validation.New([]validation.FieldIssue{
			{Field: "type", MsgID: "validate.dataset_type_invalid"},
		})
	}
	items, total, err := s.store.List(ctx, q)
	if err != nil {
		logging.ErrorS(err, "list datasets failed", "datasourceId", q.DatasourceID, "type", q.Type)
		return apis.PageResult[*Dataset]{}, err
	}
	return *apis.NewPageResult(items, total, q.PageQuery), nil
}

func (s *Service) GetByID(ctx context.Context, id string) (*Dataset, error) {
	defer logging.Trace("dataset.GetByID", "id", id)()
	if strings.TrimSpace(id) == "" {
		return nil, response.ErrBadRequestI18n("dataset.id_required")
	}
	return s.store.GetByID(ctx, id)
}

func ensureMQTTDatasetSchema(dsType string, qCfg json.RawMessage, fields []FieldSchema) ([]FieldSchema, error) {
	if dsType != datasource.TypeMQTT {
		return fields, nil
	}
	var cfg MQTTQueryConfig
	if err := json.Unmarshal(qCfg, &cfg); err != nil {
		return nil, response.ErrBadRequest("解析 MQTT 数据集配置失败")
	}
	if !hasSamplePayload(cfg.SamplePayload) {
		return nil, response.ErrBadRequest("MQTT 数据集必须填写负载")
	}
	if len(fields) > 0 {
		return fields, nil
	}
	data, _, err := execSamplePayload(qCfg, "topic", "MQTT")
	if err != nil {
		return nil, response.ErrBadRequest(err.Error())
	}
	_, inferred, _ := InferSchema(data)
	return inferred, nil
}

// SyncMQTTSchema connects to the MQTT broker, waits up to 10 seconds for one topic message,
// and returns the raw payload together with fields inferred from responsePath.
func (s *Service) SyncMQTTSchema(ctx context.Context, req MQTTSchemaSyncRequest) (*MQTTSchemaSyncResult, error) {
	defer logging.Trace("dataset.SyncMQTTSchema", "datasourceId", req.DatasourceID, "topic", req.Topic)()
	dsID := strings.TrimSpace(req.DatasourceID)
	if dsID == "" {
		return nil, response.ErrBadRequest("请选择 MQTT 数据源")
	}
	ds, err := s.dsSvc.GetByID(ctx, dsID)
	if err != nil {
		return nil, err
	}
	if ds.Type != datasource.TypeMQTT {
		return nil, response.ErrBadRequest("仅 MQTT 数据源支持同步 Schema")
	}
	topic := strings.TrimSpace(req.Topic)
	if topic == "" {
		return nil, response.ErrBadRequest("请填写 MQTT Topic")
	}
	timeoutCtx, cancel := context.WithTimeout(ctx, 10*time.Second)
	defer cancel()
	msg, err := datasource.FetchMQTTTopicSample(timeoutCtx, ds, topic, req.QoS, 10*time.Second)
	if err != nil {
		return nil, response.ErrBadRequest(err.Error())
	}
	if msg == nil {
		return nil, response.ErrBadRequest("10 秒内未收到 MQTT 消息，请确认 Topic 和 Broker 后重试")
	}
	data, parseErr := decodeStreamPayload(msg.Payload, strings.TrimSpace(req.ResponsePath), map[string]any{
		"topic": msg.Topic,
		"value": string(msg.Payload),
	})
	if parseErr != nil {
		return nil, response.ErrBadRequest(parseErr.Error())
	}
	shape, fields, _ := InferSchema(data)
	return &MQTTSchemaSyncResult{
		Payload:   string(msg.Payload),
		Data:      data,
		DataShape: shape,
		Fields:    fields,
		Message:   "MQTT 消息获取成功",
	}, nil
}

func (s *Service) Create(ctx context.Context, req CreateRequest, operator string) (*Dataset, error) {
	defer logging.Trace("dataset.Create", "name", req.Name, "datasourceId", req.DatasourceID, "operator", operator)()

	issues := make([]validation.FieldIssue, 0)
	name := strings.TrimSpace(req.Name)
	if name == "" {
		issues = append(issues, validation.FieldIssue{Field: "name", MsgID: "validate.dataset_name_required"})
	}
	dsID := strings.TrimSpace(req.DatasourceID)
	if dsID == "" {
		issues = append(issues, validation.FieldIssue{Field: "datasourceId", MsgID: "validate.dataset_datasource_required"})
	}
	shape := strings.TrimSpace(req.DataShape)
	if shape == "" {
		shape = DataShapeArray
	}
	if !IsValidDataShape(shape) {
		issues = append(issues, validation.FieldIssue{Field: "dataShape", MsgID: "validate.dataset_shape_invalid"})
	}
	if req.RefreshIntervalMs < 0 {
		issues = append(issues, validation.FieldIssue{Field: "refreshIntervalMs", MsgID: "validate.dataset_refresh_invalid"})
	}
	qCfg := req.QueryConfig
	if len(qCfg) == 0 {
		qCfg = json.RawMessage(`{}`)
	}
	if !json.Valid(qCfg) {
		issues = append(issues, validation.FieldIssue{Field: "queryConfig", MsgID: "validate.dataset_query_config_invalid"})
	}
	status := StatusEnabled
	if req.Status != nil {
		if *req.Status != StatusDisabled && *req.Status != StatusEnabled {
			issues = append(issues, validation.FieldIssue{Field: "status", MsgID: "validate.dataset_status_invalid"})
		} else {
			status = *req.Status
		}
	}
	if err := validation.New(issues); err != nil {
		return nil, err
	}

	ds, err := s.dsSvc.GetByID(ctx, dsID)
	if err != nil {
		return nil, err
	}
	if exec, ok := GetExecutor(ds.Type); ok {
		normalizedQuery, err := exec.ValidateQuery(qCfg)
		if err != nil {
			return nil, err
		}
		qCfg = normalizedQuery
	}

	fields := req.FieldsSchema
	if fields == nil {
		fields = make([]FieldSchema, 0)
	}
	var schemaErr error
	fields, schemaErr = ensureMQTTDatasetSchema(ds.Type, qCfg, fields)
	if schemaErr != nil {
		return nil, schemaErr
	}

	id := strings.TrimSpace(req.ID)
	if id == "" {
		id = ulid.Make().String()
	} else if _, err := s.store.GetByID(ctx, id); err == nil {
		return nil, response.ErrConflict("数据集 ID 已存在")
	}

	d := &Dataset{
		ID:                id,
		DatasourceID:      ds.ID,
		Name:              name,
		Type:              ds.Type,
		DataShape:         shape,
		RefreshIntervalMs: req.RefreshIntervalMs,
		Status:            status,
		QueryConfig:       qCfg,
		FieldsSchema:      fields,
		Description:       strings.TrimSpace(req.Description),
		CreatedBy:         operator,
		UpdatedBy:         operator,
	}
	if err := s.store.Create(ctx, d); err != nil {
		logging.ErrorS(err, "create dataset failed", "name", d.Name, "datasourceId", d.DatasourceID)
		return nil, err
	}
	created, err := s.store.GetByID(ctx, d.ID)
	if err != nil {
		return nil, err
	}
	if exec, ok := GetExecutor(created.Type); ok {
		if hookErr := exec.OnCreated(ctx, created); hookErr != nil {
			logging.ErrorS(hookErr, "dataset OnCreated hook failed", "id", created.ID, "type", created.Type)
		}
	}
	logging.InfoS("dataset created", "id", created.ID, "name", created.Name, "type", created.Type, "datasourceId", created.DatasourceID, "operator", operator)
	return created, nil
}

func (s *Service) Update(ctx context.Context, id string, req UpdateRequest, operator string) (*Dataset, error) {
	defer logging.Trace("dataset.Update", "id", id, "operator", operator)()

	existing, err := s.store.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}
	oldCopy := *existing

	issues := make([]validation.FieldIssue, 0)
	if req.DatasourceID != nil {
		dsID := strings.TrimSpace(*req.DatasourceID)
		if dsID == "" {
			issues = append(issues, validation.FieldIssue{Field: "datasourceId", MsgID: "validate.dataset_datasource_required"})
		} else if dsID != existing.DatasourceID {
			ds, err := s.dsSvc.GetByID(ctx, dsID)
			if err != nil {
				return nil, err
			}
			if ds.Type != existing.Type {
				issues = append(issues, validation.FieldIssue{Field: "datasourceId", MsgID: "validate.dataset_datasource_type_mismatch"})
			} else {
				existing.DatasourceID = ds.ID
			}
		}
	}
	if req.Name != nil {
		name := strings.TrimSpace(*req.Name)
		if name == "" {
			issues = append(issues, validation.FieldIssue{Field: "name", MsgID: "validate.dataset_name_required"})
		} else {
			existing.Name = name
		}
	}
	if req.DataShape != nil {
		shape := strings.TrimSpace(*req.DataShape)
		if !IsValidDataShape(shape) {
			issues = append(issues, validation.FieldIssue{Field: "dataShape", MsgID: "validate.dataset_shape_invalid"})
		} else {
			existing.DataShape = shape
		}
	}
	if req.RefreshIntervalMs != nil {
		if *req.RefreshIntervalMs < 0 {
			issues = append(issues, validation.FieldIssue{Field: "refreshIntervalMs", MsgID: "validate.dataset_refresh_invalid"})
		} else {
			existing.RefreshIntervalMs = *req.RefreshIntervalMs
		}
	}
	if req.Status != nil {
		if *req.Status != StatusDisabled && *req.Status != StatusEnabled {
			issues = append(issues, validation.FieldIssue{Field: "status", MsgID: "validate.dataset_status_invalid"})
		} else {
			existing.Status = *req.Status
		}
	}
	if len(req.QueryConfig) > 0 {
		if !json.Valid(req.QueryConfig) {
			issues = append(issues, validation.FieldIssue{Field: "queryConfig", MsgID: "validate.dataset_query_config_invalid"})
		} else {
			qCfg := req.QueryConfig
			if exec, ok := GetExecutor(existing.Type); ok {
				if normalized, err := exec.ValidateQuery(qCfg); err != nil {
					return nil, err
				} else {
					qCfg = normalized
				}
			}
			existing.QueryConfig = qCfg
		}
	}
	if req.HasFieldsSchema {
		if req.FieldsSchema == nil {
			existing.FieldsSchema = make([]FieldSchema, 0)
		} else {
			existing.FieldsSchema = req.FieldsSchema
		}
	}
	if req.Description != nil {
		existing.Description = strings.TrimSpace(*req.Description)
	}
	if err := validation.New(issues); err != nil {
		return nil, err
	}
	existing.FieldsSchema, err = ensureMQTTDatasetSchema(existing.Type, existing.QueryConfig, existing.FieldsSchema)
	if err != nil {
		return nil, err
	}

	existing.UpdatedBy = operator
	if err := s.store.Update(ctx, existing); err != nil {
		logging.ErrorS(err, "update dataset failed", "id", id)
		return nil, err
	}
	updated, err := s.store.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}
	if exec, ok := GetExecutor(updated.Type); ok {
		if hookErr := exec.OnUpdated(ctx, &oldCopy, updated); hookErr != nil {
			logging.ErrorS(hookErr, "dataset OnUpdated hook failed", "id", id, "type", updated.Type)
		}
	}
	logging.InfoS("dataset updated", "id", id, "type", updated.Type, "operator", operator)
	return updated, nil
}

func (s *Service) UpdateStatus(ctx context.Context, id string, status int, operator string) error {
	defer logging.Trace("dataset.UpdateStatus", "id", id, "status", status, "operator", operator)()
	if status != StatusDisabled && status != StatusEnabled {
		return validation.New([]validation.FieldIssue{
			{Field: "status", MsgID: "validate.dataset_status_invalid"},
		})
	}
	d, err := s.store.GetByID(ctx, id)
	if err != nil {
		return err
	}
	if err := s.store.UpdateStatus(ctx, id, status, operator); err != nil {
		return err
	}
	if exec, ok := GetExecutor(d.Type); ok {
		if hookErr := exec.OnStatusChanged(ctx, d, status); hookErr != nil {
			logging.ErrorS(hookErr, "dataset OnStatusChanged hook failed", "id", id, "type", d.Type)
		}
	}
	logging.InfoS("dataset status updated", "id", id, "status", status, "operator", operator)
	return nil
}

func (s *Service) Delete(ctx context.Context, id string) error {
	defer logging.Trace("dataset.Delete", "id", id)()
	d, err := s.store.GetByID(ctx, id)
	if err != nil {
		return err
	}
	if err := s.store.Delete(ctx, id); err != nil {
		return err
	}
	if exec, ok := GetExecutor(d.Type); ok {
		if hookErr := exec.OnDeleted(ctx, d); hookErr != nil {
			logging.ErrorS(hookErr, "dataset OnDeleted hook failed", "id", id, "type", d.Type)
		}
	}
	logging.InfoS("dataset deleted", "id", id, "type", d.Type)
	return nil
}

// BatchDelete removes multiple datasets and runs executor cleanup hooks.
func (s *Service) BatchDelete(ctx context.Context, ids []string, operator string) (int64, error) {
	defer logging.Trace("dataset.BatchDelete", "count", len(ids), "operator", operator)()

	seen := make(map[string]struct{}, len(ids))
	cleaned := make([]string, 0, len(ids))
	for _, id := range ids {
		id = strings.TrimSpace(id)
		if id == "" {
			continue
		}
		if _, ok := seen[id]; ok {
			continue
		}
		seen[id] = struct{}{}
		cleaned = append(cleaned, id)
	}
	if len(cleaned) == 0 {
		return 0, validation.New([]validation.FieldIssue{
			{Field: "ids", MsgID: "validate.dataset_ids_required"},
		})
	}

	items := make([]*Dataset, 0, len(cleaned))
	validIDs := make([]string, 0, len(cleaned))
	for _, id := range cleaned {
		d, err := s.store.GetByID(ctx, id)
		if err != nil {
			continue // 已删除或不存在的记录直接跳过
		}
		items = append(items, d)
		validIDs = append(validIDs, id)
	}
	if len(validIDs) == 0 {
		return 0, nil
	}

	deleted, err := s.store.BatchDelete(ctx, validIDs)
	if err != nil {
		return 0, err
	}
	for _, d := range items {
		if exec, ok := GetExecutor(d.Type); ok {
			if hookErr := exec.OnDeleted(ctx, d); hookErr != nil {
				logging.ErrorS(hookErr, "dataset OnDeleted hook failed", "id", d.ID, "type", d.Type)
			}
		}
	}
	logging.InfoS("datasets deleted", "count", deleted, "operator", operator)
	return deleted, nil
}

// TestByConfig tests a transient dataset query against a persisted datasource.
func (s *Service) TestByConfig(ctx context.Context, req TestRequest) (TestResult, error) {
	defer logging.Trace("dataset.TestByConfig", "datasourceId", req.DatasourceID)()
	dsID := strings.TrimSpace(req.DatasourceID)
	if dsID == "" {
		return TestResult{}, validation.New([]validation.FieldIssue{
			{Field: "datasourceId", MsgID: "validate.dataset_datasource_required"},
		})
	}
	ds, err := s.dsSvc.GetByID(ctx, dsID)
	if err != nil {
		return TestResult{}, err
	}
	res := ExecuteDataset(ctx, ds, req.QueryConfig, req.Params)
	if shouldRecordDatasourceConnect(ds.Type) {
		errMsg := ""
		if !res.OK {
			errMsg = res.Message
		}
		s.dsSvc.RecordConnectResult(ctx, ds.ID, res.OK, errMsg)
	}
	logging.V(2).InfoS("dataset tested by config", "datasourceId", ds.ID, "type", ds.Type, "ok", res.OK, "rows", res.RowCount, "latencyMs", res.LatencyMs)
	return res, nil
}

// TestByID executes a persisted dataset and optionally syncs inferred fieldsSchema & dataShape back to DB.
func (s *Service) TestByID(ctx context.Context, id string, req TestByIDRequest, operator string) (TestResult, error) {
	defer logging.Trace("dataset.TestByID", "id", id, "syncSchema", req.SyncSchema)()
	d, err := s.store.GetByID(ctx, id)
	if err != nil {
		return TestResult{}, err
	}
	ds, err := s.dsSvc.GetByID(ctx, d.DatasourceID)
	if err != nil {
		return TestResult{}, err
	}
	res := ExecuteDataset(ctx, ds, d.QueryConfig, req.Params)
	if shouldRecordDatasourceConnect(ds.Type) {
		errMsg := ""
		if !res.OK {
			errMsg = res.Message
		}
		s.dsSvc.RecordConnectResult(ctx, ds.ID, res.OK, errMsg)
	}
	if res.OK && req.SyncSchema {
		fieldsToSave := res.Fields
		shapeToSave := res.DataShape
		if ds.Type == datasource.TypeHarnsIoT {
			var dsCfg datasource.HarnsIoTConfig
			var qCfg HarnsIotConfig
			if json.Unmarshal(ds.Config, &dsCfg) == nil && json.Unmarshal(d.QueryConfig, &qCfg) == nil && strings.TrimSpace(qCfg.ThingModelID) != "" {
				if detail, derr := fetchHarnsIoTThingModelDetail(ctx, dsCfg, strings.TrimSpace(qCfg.ThingModelID)); derr == nil && detail != nil {
					tslFields := buildIoTThingModelFields(detail)
					if rowMap, ok := res.Data.(map[string]any); ok {
						for i := range tslFields {
							if val, exists := rowMap[tslFields[i].FieldKey]; exists {
								tslFields[i].SampleValue = val
							}
						}
					}
					fieldsToSave = tslFields
					shapeToSave = DataShapeObject
					res.Fields = tslFields
				}
			}
		}
		if uerr := s.store.UpdateSchema(ctx, d.ID, shapeToSave, fieldsToSave, operator); uerr != nil {
			logging.ErrorS(uerr, "sync dataset schema failed", "id", d.ID)
		}
	}
	logging.V(2).InfoS("dataset tested by id", "id", d.ID, "type", ds.Type, "ok", res.OK, "rows", res.RowCount, "latencyMs", res.LatencyMs)
	return res, nil
}

func shouldRecordDatasourceConnect(dsType string) bool {
	switch dsType {
	case datasource.TypeHTTP, datasource.TypeDatabase, datasource.TypeRedis, datasource.TypeMQTT, datasource.TypeKafka:
		return true
	default:
		return false
	}
}
