package dataset

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"strings"
	"time"

	"github.com/oklog/ulid/v2"

	"harns-platform/pkg/twin/apis"
	"harns-platform/pkg/twin/apis/response"
	"harns-platform/pkg/twin/datasource"
	"harns-platform/pkg/twin/logging"
	"harns-platform/pkg/twin/validation"
)

// DatasourceProvider abstracts the datasource lookup & status feedback needed by Dataset Service.
type DatasourceProvider interface {
	GetByID(ctx context.Context, id string) (*datasource.Datasource, error)
	RecordConnectResult(ctx context.Context, id string, ok bool, errMsg string)
}

// SceneReferenceProvider reports scenes currently referencing a dataset.
type SceneReferenceProvider interface {
	ListDatasetSceneNames(ctx context.Context, datasetID string) ([]string, error)
}

// Service orchestrates dataset CRUD, structured logging, localized validation,
// and query test/preview execution.
type Service struct {
	store          Store
	dsSvc          DatasourceProvider
	dataQueryGuard func() error
	sceneRefs      SceneReferenceProvider
	kafkaSync      *KafkaDatasetSyncManager
}

func NewService(store Store, dsSvc DatasourceProvider) *Service {
	return &Service{store: store, dsSvc: dsSvc}
}

func (s *Service) SetDataQueryGuard(guard func() error) {
	s.dataQueryGuard = guard
}

func (s *Service) SetSceneReferenceProvider(provider SceneReferenceProvider) {
	s.sceneRefs = provider
}

func (s *Service) SetKafkaDatasetSyncManager(m *KafkaDatasetSyncManager) {
	s.kafkaSync = m
}

func (s *Service) notifyKafkaDatasetSync() {
	if s != nil && s.kafkaSync != nil {
		s.kafkaSync.Notify()
	}
}

func (s *Service) checkDataQueryGuard() error {
	if s == nil || s.dataQueryGuard == nil {
		return nil
	}
	return s.dataQueryGuard()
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

func (s *Service) Exists(ctx context.Context, id string) (bool, error) {
	return s.store.Exists(ctx, strings.TrimSpace(id))
}

func validateMQTTControlConfig(dsType string, purpose int, qCfg json.RawMessage) error {
	if dsType != datasource.TypeMQTT || purpose != PurposeControl {
		return nil
	}
	var cfg MQTTQueryConfig
	if err := json.Unmarshal(qCfg, &cfg); err != nil {
		return response.ErrBadRequest("解析 MQTT 数据集配置失败")
	}
	if strings.TrimSpace(cfg.PayloadTemplate) == "" {
		return validation.New([]validation.FieldIssue{{
			Field: "queryConfig.payloadTemplate",
			MsgID: "validate.dataset_mqtt_payload_template_required",
		}})
	}
	return nil
}

func normalizeMQTTControlConfig(dsType string, purpose int, qCfg json.RawMessage) (json.RawMessage, error) {
	if dsType != datasource.TypeMQTT || purpose != PurposeControl {
		return qCfg, nil
	}
	var cfg MQTTQueryConfig
	if err := json.Unmarshal(qCfg, &cfg); err != nil {
		return nil, response.ErrBadRequest("解析 MQTT 数据集配置失败")
	}
	cfg.Topic = strings.TrimSpace(cfg.Topic)
	if cfg.Topic == "" {
		return nil, validation.New([]validation.FieldIssue{{Field: "queryConfig.topic", MsgID: "validate.dataset_mqtt_topic_required"}})
	}
	cfg.PayloadTemplate = strings.TrimSpace(cfg.PayloadTemplate)
	if cfg.PayloadTemplate == "" {
		return nil, validation.New([]validation.FieldIssue{{Field: "queryConfig.payloadTemplate", MsgID: "validate.dataset_mqtt_payload_template_required"}})
	}
	cfg.ResponsePath = ""
	cfg.SamplePayload = nil
	cfg.TransformScript = ""
	normalized, err := json.Marshal(cfg)
	if err != nil {
		return nil, response.ErrBadRequest("序列化 MQTT 数据集配置失败")
	}
	return normalized, nil
}

func normalizeHTTPControlConfig(dsType string, purpose int, qCfg json.RawMessage) (json.RawMessage, error) {
	if dsType != datasource.TypeHTTP || purpose != PurposeControl {
		return qCfg, nil
	}
	var cfg HTTPQueryConfig
	if err := json.Unmarshal(qCfg, &cfg); err != nil {
		return nil, response.ErrBadRequest("解析 HTTP 数据集配置失败")
	}
	cfg.Method = strings.ToUpper(strings.TrimSpace(cfg.Method))
	if cfg.Method != http.MethodPost && cfg.Method != http.MethodPut {
		return nil, validation.New([]validation.FieldIssue{{
			Field: "queryConfig.method",
			MsgID: "validate.dataset_http_control_method_invalid",
		}})
	}
	cfg.TransformScript = ""
	cfg.ResponsePath = ""
	cfg.SamplePayload = nil
	normalized, err := json.Marshal(cfg)
	if err != nil {
		return nil, response.ErrBadRequest("序列化 HTTP 数据集配置失败")
	}
	return normalized, nil
}

func normalizeKafkaControlConfig(dsType string, purpose int, qCfg json.RawMessage) (json.RawMessage, error) {
	if dsType != datasource.TypeKafka || purpose != PurposeControl {
		return qCfg, nil
	}
	var cfg KafkaQueryConfig
	if err := json.Unmarshal(qCfg, &cfg); err != nil {
		return nil, response.ErrBadRequest("解析 Kafka 数据集配置失败")
	}
	cfg.Topic = strings.TrimSpace(cfg.Topic)
	if cfg.Topic == "" {
		return nil, validation.New([]validation.FieldIssue{{
			Field: "queryConfig.topic",
			MsgID: "validate.dataset_kafka_topic_required",
		}})
	}
	cfg.PayloadTemplate = strings.TrimSpace(cfg.PayloadTemplate)
	if cfg.PayloadTemplate == "" {
		return nil, validation.New([]validation.FieldIssue{{
			Field: "queryConfig.payloadTemplate",
			MsgID: "validate.dataset_kafka_payload_template_required",
		}})
	}
	cfg.GroupID = ""
	cfg.ResponsePath = ""
	cfg.SamplePayload = nil
	cfg.TransformScript = ""
	cfg.AutoSyncSchema = false
	normalized, err := json.Marshal(cfg)
	if err != nil {
		return nil, response.ErrBadRequest("序列化 Kafka 数据集配置失败")
	}
	return normalized, nil
}

func normalizeRedisControlConfig(dsType string, purpose int, qCfg json.RawMessage) (json.RawMessage, error) {
	if dsType != datasource.TypeRedis || purpose != PurposeControl {
		return qCfg, nil
	}
	var cfg RedisQueryConfig
	if err := json.Unmarshal(qCfg, &cfg); err != nil {
		return nil, response.ErrBadRequest("解析 Redis 数据集配置失败")
	}
	cfg.DataType = normalizeRedisDataType(cfg.DataType)
	switch cfg.DataType {
	case "string", "hash", "list", "zset":
	default:
		return nil, validation.New([]validation.FieldIssue{{
			Field: "queryConfig.dataType",
			MsgID: "validate.dataset_redis_data_type_invalid",
		}})
	}
	cfg.Key = strings.TrimSpace(cfg.Key)
	if cfg.Key == "" {
		return nil, validation.New([]validation.FieldIssue{{
			Field: "queryConfig.key",
			MsgID: "validate.dataset_redis_key_required",
		}})
	}
	cfg.ValueTemplate = strings.TrimSpace(cfg.ValueTemplate)
	if cfg.ValueTemplate == "" {
		return nil, validation.New([]validation.FieldIssue{{
			Field: "queryConfig.valueTemplate",
			MsgID: "validate.dataset_redis_value_template_required",
		}})
	}
	if cfg.ExpireSeconds < 0 {
		return nil, validation.New([]validation.FieldIssue{{
			Field: "queryConfig.expireSeconds",
			MsgID: "validate.dataset_redis_expire_invalid",
		}})
	}
	switch cfg.DataType {
	case "string":
		cfg.Command = "set"
	case "hash":
		cfg.Command = "hset"
		cfg.Field = strings.TrimSpace(cfg.Field)
		if cfg.Field == "" {
			return nil, validation.New([]validation.FieldIssue{{
				Field: "queryConfig.field",
				MsgID: "validate.dataset_redis_field_required",
			}})
		}
	case "list":
		cmd := strings.ToLower(strings.TrimSpace(cfg.Command))
		if cmd == "" {
			cmd = "lpush"
		}
		if cmd != "lpush" && cmd != "rpush" {
			return nil, validation.New([]validation.FieldIssue{{
				Field: "queryConfig.command",
				MsgID: "validate.dataset_redis_command_invalid",
			}})
		}
		cfg.Command = cmd
	case "zset":
		cfg.Command = "zadd"
		cfg.Member = strings.TrimSpace(cfg.Member)
		cfg.Score = strings.TrimSpace(cfg.Score)
		if cfg.Member == "" {
			return nil, validation.New([]validation.FieldIssue{{
				Field: "queryConfig.member",
				MsgID: "validate.dataset_redis_member_required",
			}})
		}
		if cfg.Score == "" {
			return nil, validation.New([]validation.FieldIssue{{
				Field: "queryConfig.score",
				MsgID: "validate.dataset_redis_score_required",
			}})
		}
	}
	cfg.Keys = nil
	cfg.Fields = nil
	cfg.DynamicTestData = nil
	cfg.Limit = 0
	cfg.TransformScript = ""
	cfg.SamplePayload = nil
	normalized, err := json.Marshal(cfg)
	if err != nil {
		return nil, response.ErrBadRequest("序列化 Redis 数据集配置失败")
	}
	return normalized, nil
}

func ensureMQTTDatasetSchema(dsType string, purpose int, qCfg json.RawMessage, fields []FieldSchema) ([]FieldSchema, error) {
	if dsType != datasource.TypeMQTT {
		return fields, nil
	}
	if purpose == PurposeControl {
		return make([]FieldSchema, 0), nil
	}
	var cfg MQTTQueryConfig
	if err := json.Unmarshal(qCfg, &cfg); err != nil {
		return nil, response.ErrBadRequest("解析 MQTT 数据集配置失败")
	}
	if len(fields) > 0 {
		return fields, nil
	}
	if !hasSamplePayload(cfg.SamplePayload) {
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
	data, parseErr := decodeStreamPayload(msg.Payload, strings.TrimSpace(req.ResponsePath), strings.TrimSpace(req.TransformScript), map[string]any{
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
	purpose := DefaultDatasetPurpose(ds.Type)
	if req.Purpose != nil {
		if msgID := ValidateDatasetPurpose(ds.Type, *req.Purpose); msgID != "" {
			return nil, validation.New([]validation.FieldIssue{{Field: "purpose", MsgID: msgID}})
		}
		purpose = *req.Purpose
	}
	if exec, ok := GetExecutor(ds.Type); ok {
		normalizedQuery, err := exec.ValidateQuery(qCfg)
		if err != nil {
			return nil, err
		}
		qCfg = normalizedQuery
	}

	qCfg, err = normalizeHTTPControlConfig(ds.Type, purpose, qCfg)
	if err != nil {
		return nil, err
	}
	qCfg, err = normalizeRedisControlConfig(ds.Type, purpose, qCfg)
	if err != nil {
		return nil, err
	}
	qCfg, err = normalizeKafkaControlConfig(ds.Type, purpose, qCfg)
	if err != nil {
		return nil, err
	}
	qCfg, err = normalizeMQTTControlConfig(ds.Type, purpose, qCfg)
	if err != nil {
		return nil, err
	}

	fields := req.FieldsSchema
	if fields == nil {
		fields = make([]FieldSchema, 0)
	}
	var schemaErr error
	fields, schemaErr = ensureMQTTDatasetSchema(ds.Type, purpose, qCfg, fields)
	if schemaErr != nil {
		return nil, schemaErr
	}
	if (ds.Type == datasource.TypeHTTP || ds.Type == datasource.TypeRedis || ds.Type == datasource.TypeKafka) &&
		purpose == PurposeControl {
		shape = DataShapeObject
		fields = make([]FieldSchema, 0)
	}

	id := strings.TrimSpace(req.ID)
	if id == "" {
		id = ulid.Make().String()
	} else if _, err := s.store.GetByID(ctx, id); err == nil {
		return nil, response.ErrConflict("数据集 ID 已存在")
	}

	refreshIntervalMs := req.RefreshIntervalMs
	if ds.Type == datasource.TypeMQTT ||
		((ds.Type == datasource.TypeHTTP || ds.Type == datasource.TypeRedis || ds.Type == datasource.TypeKafka) &&
			purpose == PurposeControl) {
		refreshIntervalMs = 0
	}
	d := &Dataset{
		ID:                id,
		DatasourceID:      ds.ID,
		Name:              name,
		Type:              ds.Type,
		Purpose:           purpose,
		DataShape:         shape,
		RefreshIntervalMs: refreshIntervalMs,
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
	s.notifyKafkaDatasetSync()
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
	if existing.Purpose == 0 {
		existing.Purpose = DefaultDatasetPurpose(existing.Type)
	}
	if req.Purpose != nil {
		if msgID := ValidateDatasetPurpose(existing.Type, *req.Purpose); msgID != "" {
			issues = append(issues, validation.FieldIssue{Field: "purpose", MsgID: msgID})
		} else {
			existing.Purpose = *req.Purpose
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
	if existing.Type == datasource.TypeMQTT {
		existing.RefreshIntervalMs = 0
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
	existing.QueryConfig, err = normalizeHTTPControlConfig(existing.Type, existing.Purpose, existing.QueryConfig)
	if err != nil {
		return nil, err
	}
	existing.QueryConfig, err = normalizeRedisControlConfig(existing.Type, existing.Purpose, existing.QueryConfig)
	if err != nil {
		return nil, err
	}
	existing.QueryConfig, err = normalizeKafkaControlConfig(existing.Type, existing.Purpose, existing.QueryConfig)
	if err != nil {
		return nil, err
	}
	if (existing.Type == datasource.TypeHTTP || existing.Type == datasource.TypeRedis || existing.Type == datasource.TypeKafka) &&
		existing.Purpose == PurposeControl {
		existing.DataShape = DataShapeObject
		existing.FieldsSchema = make([]FieldSchema, 0)
		existing.RefreshIntervalMs = 0
	}
	existing.QueryConfig, err = normalizeMQTTControlConfig(existing.Type, existing.Purpose, existing.QueryConfig)
	if err != nil {
		return nil, err
	}
	existing.FieldsSchema, err = ensureMQTTDatasetSchema(existing.Type, existing.Purpose, existing.QueryConfig, existing.FieldsSchema)
	if err != nil {
		return nil, err
	}

	existing.UpdatedBy = operator
	fieldsChanged := !fieldSchemasEqual(oldCopy.FieldsSchema, existing.FieldsSchema)
	if err := s.store.Update(ctx, existing); err != nil {
		logging.ErrorS(err, "update dataset failed", "id", id)
		return nil, err
	}
	if fieldsChanged {
		if err := s.store.ReplaceFields(ctx, existing.ID, existing.FieldsSchema); err != nil {
			logging.ErrorS(err, "replace dataset fields failed", "id", id)
			return nil, err
		}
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
	s.notifyKafkaDatasetSync()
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
	s.notifyKafkaDatasetSync()
	logging.InfoS("dataset status updated", "id", id, "status", status, "operator", operator)
	return nil
}

func (s *Service) Delete(ctx context.Context, id string) error {
	defer logging.Trace("dataset.Delete", "id", id)()
	d, err := s.store.GetByID(ctx, id)
	if err != nil {
		return err
	}
	if s.sceneRefs != nil {
		names, err := s.sceneRefs.ListDatasetSceneNames(ctx, id)
		if err != nil {
			return err
		}
		if len(names) > 0 {
			return response.ErrConflictI18n("dataset.in_use_by_scene", d.Name, strings.Join(names, ", "))
		}
	}
	if err := s.store.Delete(ctx, id); err != nil {
		return err
	}
	if exec, ok := GetExecutor(d.Type); ok {
		if hookErr := exec.OnDeleted(ctx, d); hookErr != nil {
			logging.ErrorS(hookErr, "dataset OnDeleted hook failed", "id", id, "type", d.Type)
		}
	}
	s.notifyKafkaDatasetSync()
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
	if s.sceneRefs != nil {
		for _, d := range items {
			names, err := s.sceneRefs.ListDatasetSceneNames(ctx, d.ID)
			if err != nil {
				return 0, err
			}
			if len(names) > 0 {
				return 0, response.ErrConflictI18n("dataset.in_use_by_scene", d.Name, strings.Join(names, ", "))
			}
		}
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
	s.notifyKafkaDatasetSync()
	logging.InfoS("datasets deleted", "count", deleted, "operator", operator)
	return deleted, nil
}

// TestByConfig tests a transient dataset query against a persisted datasource.
func (s *Service) TestByConfig(ctx context.Context, req TestRequest) (TestResult, error) {
	defer logging.Trace("dataset.TestByConfig", "datasourceId", req.DatasourceID)()
	if err := s.checkDataQueryGuard(); err != nil {
		return TestResult{}, err
	}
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

// TestControlByConfig renders reverse-control templates with params and dispatches to the datasource.
func (s *Service) TestControlByConfig(ctx context.Context, req ControlTestRequest) (ControlTestResult, error) {
	defer logging.Trace("dataset.TestControlByConfig", "datasourceId", req.DatasourceID)()
	start := time.Now()
	dsID := strings.TrimSpace(req.DatasourceID)
	if dsID == "" {
		return ControlTestResult{}, validation.New([]validation.FieldIssue{
			{Field: "datasourceId", MsgID: "validate.dataset_datasource_required"},
		})
	}
	ds, err := s.dsSvc.GetByID(ctx, dsID)
	if err != nil {
		return ControlTestResult{}, err
	}
	if ds.Status != datasource.StatusEnabled {
		return ControlTestResult{}, response.ErrBadRequest("所属数据源未启用或连接异常，无法下发控制")
	}
	if len(req.QueryConfig) == 0 || !json.Valid(req.QueryConfig) {
		return ControlTestResult{}, validation.New([]validation.FieldIssue{
			{Field: "queryConfig", MsgID: "validate.dataset_query_config_invalid"},
		})
	}
	params := make(map[string]string, len(req.Params))
	for k, v := range req.Params {
		if tk := strings.TrimSpace(k); tk != "" {
			params[tk] = stringifyDynamicValue(v)
		}
	}
	execCtx, cancel := context.WithTimeout(ctx, defaultExecTimeout)
	defer cancel()
	qCfg := req.QueryConfig
	fail := func(err error) (ControlTestResult, error) {
		return ControlTestResult{
			OK:        false,
			Message:   err.Error(),
			LatencyMs: time.Since(start).Milliseconds(),
		}, nil
	}
	switch ds.Type {
	case datasource.TypeHTTP:
		qCfg, err = normalizeHTTPControlConfig(ds.Type, PurposeControl, qCfg)
		if err != nil {
			return ControlTestResult{}, err
		}
		exec, ok := GetExecutor(ds.Type)
		if !ok {
			return ControlTestResult{}, response.ErrBadRequest(fmt.Sprintf("不支持的数据源类型: %s", ds.Type))
		}
		normalized, normErr := exec.ValidateQuery(qCfg)
		if normErr != nil {
			return ControlTestResult{}, normErr
		}
		data, msg, execErr := exec.Execute(execCtx, ds, normalized, params)
		if execErr != nil {
			return fail(execErr)
		}
		if msg == "" {
			msg = "HTTP 反控测试下发成功"
		}
		return ControlTestResult{
			OK:        true,
			Message:   msg,
			Data:      data,
			LatencyMs: time.Since(start).Milliseconds(),
		}, nil
	case datasource.TypeMQTT:
		exec, ok := GetExecutor(ds.Type)
		if !ok {
			return ControlTestResult{}, response.ErrBadRequest(fmt.Sprintf("不支持的数据源类型: %s", ds.Type))
		}
		normalized, normErr := exec.ValidateQuery(qCfg)
		if normErr != nil {
			return ControlTestResult{}, normErr
		}
		if err := validateMQTTControlConfig(ds.Type, PurposeControl, normalized); err != nil {
			return ControlTestResult{}, err
		}
		var cfg MQTTQueryConfig
		if err := json.Unmarshal(normalized, &cfg); err != nil {
			return ControlTestResult{}, response.ErrBadRequest("解析 MQTT 反控数据集配置失败")
		}
		info, execErr := executeMQTTControl(execCtx, "test", ds, cfg, params, "test")
		if execErr != nil {
			return fail(execErr)
		}
		return ControlTestResult{
			OK:        true,
			Message:   "MQTT 反控测试下发成功",
			Data:      info,
			LatencyMs: time.Since(start).Milliseconds(),
		}, nil
	case datasource.TypeRedis:
		qCfg, err = normalizeRedisControlConfig(ds.Type, PurposeControl, qCfg)
		if err != nil {
			return ControlTestResult{}, err
		}
		var cfg RedisQueryConfig
		if err := json.Unmarshal(qCfg, &cfg); err != nil {
			return ControlTestResult{}, response.ErrBadRequest("解析 Redis 反控数据集配置失败")
		}
		info, execErr := executeRedisControl(execCtx, "test", ds, cfg, params, "test")
		if execErr != nil {
			return fail(execErr)
		}
		return ControlTestResult{
			OK:        true,
			Message:   "Redis 反控测试下发成功",
			Data:      info,
			LatencyMs: time.Since(start).Milliseconds(),
		}, nil
	case datasource.TypeKafka:
		qCfg, err = normalizeKafkaControlConfig(ds.Type, PurposeControl, qCfg)
		if err != nil {
			return ControlTestResult{}, err
		}
		var cfg KafkaQueryConfig
		if err := json.Unmarshal(qCfg, &cfg); err != nil {
			return ControlTestResult{}, response.ErrBadRequest("解析 Kafka 反控数据集配置失败")
		}
		info, execErr := executeKafkaControl(execCtx, "test", ds, cfg, params, "test")
		if execErr != nil {
			return fail(execErr)
		}
		return ControlTestResult{
			OK:        true,
			Message:   "Kafka 反控测试下发成功",
			Data:      info,
			LatencyMs: time.Since(start).Milliseconds(),
		}, nil
	default:
		return ControlTestResult{}, response.ErrBadRequest(fmt.Sprintf("数据集类型 %s 暂不支持反控测试", ds.Type))
	}
}

// TestByID executes a persisted dataset and optionally syncs inferred fieldsSchema & dataShape back to DB.
func (s *Service) TestByID(ctx context.Context, id string, req TestByIDRequest, operator string) (TestResult, error) {
	defer logging.Trace("dataset.TestByID", "id", id, "syncSchema", req.SyncSchema)()
	if err := s.checkDataQueryGuard(); err != nil {
		return TestResult{}, err
	}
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
