package dataset

import (
	"bytes"
	"encoding/json"
	"errors"
	"reflect"
	"strings"
	"time"

	"harns-platform/pkg/twin/apis"
	"harns-platform/pkg/twin/datasource"
)

const (
	DataShapeObject = "object"
	DataShapeArray  = "array"

	StatusDisabled = 0
	StatusEnabled  = 1

	DefaultDatasetRefreshIntervalMs = 1000

	PurposeCollect = 1
	PurposeControl = 2
	PurposeBoth    = 3

	HTTPBodyTypeNone           = "none"
	HTTPBodyTypeJSON           = "json"
	HTTPBodyTypeFormURLEncoded = "x-www-form-urlencoded"
	HTTPBodyTypeFormData       = "form-data"

	RedisParamTypeFixed   = "fixed"
	RedisParamTypeDynamic = "dynamic"
)

// ErrInvalidDynamicTestData indicates dynamicTestData is not a valid JSON object.
var ErrInvalidDynamicTestData = errors.New("dynamicTestData must be a JSON object")

func IsValidDataShape(shape string) bool {
	return shape == DataShapeObject || shape == DataShapeArray
}

func IsValidDatasetPurpose(purpose int) bool {
	return purpose == PurposeCollect || purpose == PurposeControl || purpose == PurposeBoth
}

func DefaultDatasetPurpose(dsType string) int {
	switch dsType {
	case datasource.TypeHarnsGateway, datasource.TypeHarnsIoT:
		return PurposeBoth
	default:
		return PurposeCollect
	}
}

func ValidateDatasetPurpose(dsType string, purpose int) string {
	if !IsValidDatasetPurpose(purpose) {
		return "validate.dataset_purpose_invalid"
	}
	switch dsType {
	case datasource.TypeHarnsGateway, datasource.TypeHarnsIoT:
		if purpose != PurposeBoth {
			return "validate.dataset_purpose_not_supported"
		}
	case datasource.TypeHTTP, datasource.TypeMQTT, datasource.TypeKafka, datasource.TypeRedis:
		if purpose == PurposeBoth {
			return "validate.dataset_purpose_not_supported"
		}
	case datasource.TypeWebSocket:
		// websocket supports collect, control, and both
	default:
		if purpose != PurposeCollect {
			return "validate.dataset_purpose_not_supported"
		}
	}
	return ""
}

func IsValidHTTPBodyType(bodyType string) bool {
	switch bodyType {
	case HTTPBodyTypeNone, HTTPBodyTypeJSON, HTTPBodyTypeFormURLEncoded, HTTPBodyTypeFormData:
		return true
	default:
		return false
	}
}

// DynamicParams stores default/test dynamic parameter values for {{param}} placeholders.
// It accepts either a JSON object ({"zone":"A1"}) or a JSON-encoded object string ("{\"zone\":\"A1\"}").
type DynamicParams map[string]any

func (p *DynamicParams) UnmarshalJSON(data []byte) error {
	trimmed := bytes.TrimSpace(data)
	if len(trimmed) == 0 || bytes.Equal(trimmed, []byte("null")) {
		*p = nil
		return nil
	}
	if trimmed[0] == '"' {
		var rawStr string
		if err := json.Unmarshal(trimmed, &rawStr); err != nil {
			return ErrInvalidDynamicTestData
		}
		rawStr = strings.TrimSpace(rawStr)
		if rawStr == "" {
			*p = nil
			return nil
		}
		trimmed = []byte(rawStr)
	}
	if len(trimmed) == 0 || trimmed[0] != '{' {
		return ErrInvalidDynamicTestData
	}
	dec := json.NewDecoder(bytes.NewReader(trimmed))
	dec.UseNumber()
	var m map[string]any
	if err := dec.Decode(&m); err != nil {
		return ErrInvalidDynamicTestData
	}
	if dec.More() {
		return ErrInvalidDynamicTestData
	}
	*p = m
	return nil
}

// StringList decodes either a JSON string array (["k1","k2"]) or a string (JSON array string or single key).
type StringList []string

func (s *StringList) UnmarshalJSON(data []byte) error {
	trimmed := bytes.TrimSpace(data)
	if len(trimmed) == 0 || bytes.Equal(trimmed, []byte("null")) {
		*s = nil
		return nil
	}
	if trimmed[0] == '[' {
		var arr []string
		if err := json.Unmarshal(trimmed, &arr); err != nil {
			return err
		}
		*s = arr
		return nil
	}
	if trimmed[0] == '"' {
		var raw string
		if err := json.Unmarshal(trimmed, &raw); err != nil {
			return err
		}
		raw = strings.TrimSpace(raw)
		if raw == "" {
			*s = nil
			return nil
		}
		if strings.HasPrefix(raw, "[") {
			var arr []string
			if err := json.Unmarshal([]byte(raw), &arr); err == nil {
				*s = arr
				return nil
			}
		}
		*s = []string{raw}
		return nil
	}
	return errors.New("expected string array or string")
}

// FieldSchema describes a single parsed/editable field of a dataset.
type FieldSchema struct {
	FieldKey    string `json:"fieldKey"`
	FieldName   string `json:"fieldName"`
	ValueType   string `json:"valueType"`             // string / number / boolean / object / array
	RawDataType string `json:"rawDataType,omitempty"` // gateway raw dataType: bool / bit / int16 / float32 ...
	AccessMode  string `json:"accessMode,omitempty"`  // r / w / rw
	Writable    bool   `json:"writable,omitempty"`    // !isCalculated && (accessMode == "w" || accessMode == "rw")
	Unit        string `json:"unit,omitempty"`
	SampleValue any    `json:"sampleValue,omitempty"`
}

// Dataset represents a row in the `dataset` table.
type Dataset struct {
	ID                string          `json:"id"`
	DatasourceID      string          `json:"datasourceId"`
	Name              string          `json:"name"`
	Type              string          `json:"type"`
	Purpose           int             `json:"purpose"`
	DataShape         string          `json:"dataShape"`
	RefreshIntervalMs int             `json:"refreshIntervalMs"`
	Status            int             `json:"status"`
	QueryConfig       json.RawMessage `json:"queryConfig"`
	FieldsSchema      []FieldSchema   `json:"fieldsSchema"`
	FieldCount        int             `json:"fieldCount"`
	Description       string          `json:"description,omitempty"`
	CreatedBy         string          `json:"createdBy"`
	UpdatedBy         string          `json:"updatedBy"`
	CreatedAt         time.Time       `json:"createdAt"`
	UpdatedAt         time.Time       `json:"updatedAt"`
}

// KeyValue represents a query parameter, form field, or header entry.
type KeyValue struct {
	Key      string `json:"key"`
	Value    string `json:"value"`
	Disabled bool   `json:"disabled,omitempty"`
}

// HTTPQueryConfig defines query settings for HTTP datasets.
type HTTPQueryConfig struct {
	Method          string            `json:"method,omitempty"` // GET / POST / PUT / DELETE / PATCH
	Path            string            `json:"path"`
	Headers         map[string]string `json:"headers,omitempty"`
	QueryParams     []KeyValue        `json:"queryParams,omitempty"`
	BodyType        string            `json:"bodyType,omitempty"`        // none / json / x-www-form-urlencoded / form-data
	Body            string            `json:"body,omitempty"`            // raw JSON body (or form pairs JSON/query string)
	FormBody        []KeyValue        `json:"formBody,omitempty"`        // structured form fields for x-www-form-urlencoded / form-data
	DynamicTestData DynamicParams     `json:"dynamicTestData,omitempty"` // default/test dynamic parameters for {{param}}
	ResponsePath    string            `json:"responsePath,omitempty"`
	TransformScript string            `json:"transformScript,omitempty"`
	SamplePayload   json.RawMessage   `json:"samplePayload,omitempty"`
}

// DatabaseQueryConfig defines query settings for database datasets.
type DatabaseQueryConfig struct {
	Mode            string          `json:"mode,omitempty"` // table / sql
	Table           string          `json:"table,omitempty"`
	SQL             string          `json:"sql,omitempty"`
	DynamicTestData DynamicParams   `json:"dynamicTestData,omitempty"` // default/test dynamic parameters for {{param}} in SQL
	Limit           int             `json:"limit,omitempty"`
	TransformScript string          `json:"transformScript,omitempty"`
	SamplePayload   json.RawMessage `json:"samplePayload,omitempty"`
}

// MQTTQueryConfig defines subscription settings for MQTT datasets.
type MQTTQueryConfig struct {
	Topic           string          `json:"topic"`
	QoS             int             `json:"qos,omitempty"`
	ResponsePath    string          `json:"responsePath,omitempty"`
	SamplePayload   json.RawMessage `json:"samplePayload,omitempty"`
	TransformScript string          `json:"transformScript,omitempty"`
	PayloadTemplate string          `json:"payloadTemplate,omitempty"`
}

// WebSocketQueryConfig defines channel settings for WebSocket datasets.
type WebSocketQueryConfig struct {
	Channel          string          `json:"channel,omitempty"`
	SubscribeMessage string          `json:"subscribeMessage,omitempty"`
	ResponsePath     string          `json:"responsePath,omitempty"`
	SamplePayload    json.RawMessage `json:"samplePayload,omitempty"`
	TransformScript  string          `json:"transformScript,omitempty"`
}

// RedisQueryConfig defines key query settings for Redis datasets.
type RedisQueryConfig struct {
	DataType        string          `json:"dataType,omitempty"`        // string / hash / list / zset
	ParamType       string          `json:"paramType,omitempty"`       // fixed / dynamic (also accepts "1" / "2")
	Key             string          `json:"key,omitempty"`             // single key or template (backward-compatible)
	Keys            StringList      `json:"keys,omitempty"`            // batch keys (e.g. ["key1", "key2"])
	Fields          StringList      `json:"fields,omitempty"`          // hash fields (optional; empty = all fields)
	DynamicTestData DynamicParams   `json:"dynamicTestData,omitempty"` // default/test dynamic params
	Limit           int64           `json:"limit,omitempty"`
	TransformScript string          `json:"transformScript,omitempty"`
	SamplePayload   json.RawMessage `json:"samplePayload,omitempty"`

	// Reverse-control fields.
	Command       string `json:"command,omitempty"`       // set / hset / lpush / rpush / zadd
	Field         string `json:"field,omitempty"`         // hash field template
	ValueTemplate string `json:"valueTemplate,omitempty"` // value template, e.g. ${{value}}
	Member        string `json:"member,omitempty"`        // zset member template
	Score         string `json:"score,omitempty"`         // zset score template or number
	ExpireSeconds int64  `json:"expireSeconds,omitempty"` // string SET optional EX seconds
}

// KafkaQueryConfig defines topic settings for Kafka datasets.
type KafkaQueryConfig struct {
	Topic           string          `json:"topic"`
	GroupID         string          `json:"groupId,omitempty"`
	ResponsePath    string          `json:"responsePath,omitempty"`
	SamplePayload   json.RawMessage `json:"samplePayload,omitempty"`
	TransformScript string          `json:"transformScript,omitempty"`
	PayloadTemplate string          `json:"payloadTemplate,omitempty"`
	AutoSyncSchema  bool            `json:"autoSyncSchema,omitempty"`
}

// HarnsGatewayConfig defines query settings for harnsGateway datasets.
type HarnsGatewayConfig struct {
	CollectionID   string `json:"collectionId"`
	CollectionName string `json:"collectionName,omitempty"`
	DriverType     string `json:"driverType,omitempty"`
	DriverModel    string `json:"driverModel,omitempty"`
}

// HarnsIotConfig defines query settings for harnsIot datasets (1 ThingModel = 1 Dataset).
type HarnsIotConfig struct {
	ThingModelID    string          `json:"thingModelId,omitempty"`
	ThingModelKey   string          `json:"thingModelKey,omitempty"`
	ThingModelName  string          `json:"thingModelName,omitempty"`
	TestDeviceKey   string          `json:"testDeviceKey,omitempty"`
	ResponsePath    string          `json:"responsePath,omitempty"`
	SamplePayload   json.RawMessage `json:"samplePayload,omitempty"`
	TransformScript string          `json:"transformScript,omitempty"`
	Extra           map[string]any  `json:"extra,omitempty"`
}

// IoTDeviceItem describes a device (Thing) belonging to a harnsIot dataset's ThingModel.
type IoTDeviceItem struct {
	ID             string `json:"id"`
	ThingModelID   string `json:"thingModelId"`
	DeviceKey      string `json:"deviceKey"`
	DeviceName     string `json:"deviceName"`
	Enable         int    `json:"enable"`
	OnlineStatus   int    `json:"onlineStatus"`
	LastActiveTime *int64 `json:"lastActiveTime,omitempty"`
}

// ListQuery filters GET /api/v1/datasets.
type ListQuery struct {
	apis.PageQuery
	DatasourceID  string `form:"datasourceId"`
	Type          string `form:"type"`
	Keyword       string `form:"keyword"`
	Status        string `form:"status"`
	IncludeFields bool   `form:"includeFields"`
}

// CreateRequest is the payload for POST /api/v1/datasets.
type CreateRequest struct {
	ID                string          `json:"id"`
	DatasourceID      string          `json:"datasourceId"`
	Name              string          `json:"name"`
	Purpose           *int            `json:"purpose"`
	DataShape         string          `json:"dataShape"`
	RefreshIntervalMs int             `json:"refreshIntervalMs"`
	Status            *int            `json:"status"`
	QueryConfig       json.RawMessage `json:"queryConfig"`
	FieldsSchema      []FieldSchema   `json:"fieldsSchema"`
	Description       string          `json:"description"`
}

// UpdateRequest is the payload for PUT /api/v1/datasets/:id.
type UpdateRequest struct {
	DatasourceID      *string         `json:"datasourceId"`
	Name              *string         `json:"name"`
	Purpose           *int            `json:"purpose"`
	DataShape         *string         `json:"dataShape"`
	RefreshIntervalMs *int            `json:"refreshIntervalMs"`
	Status            *int            `json:"status"`
	QueryConfig       json.RawMessage `json:"queryConfig"`
	FieldsSchema      []FieldSchema   `json:"fieldsSchema"`
	HasFieldsSchema   bool            `json:"-"`
	Description       *string         `json:"description"`
}

// UpdateStatusRequest is the payload for PATCH /api/v1/datasets/:id/status.
type UpdateStatusRequest struct {
	Status int `json:"status"`
}

// BatchDeleteRequest is the payload for POST /api/v1/datasets/batch-delete.
type BatchDeleteRequest struct {
	IDs []string `json:"ids" binding:"required,min=1,max=500,dive,required"`
}

// ControlActionItem represents one variable write command.
type ControlActionItem struct {
	Name  string `json:"name"`
	Value any    `json:"value"`
}

// ControlRequest is the payload for dataset reverse control (via WS control frame or POST /api/v1/datasets/:id/control).
type ControlRequest struct {
	Actions   []ControlActionItem `json:"actions"`
	SessionID string              `json:"sessionId,omitempty"`
}

// ControlResult describes the outcome of a reverse control execution.
type ControlResult struct {
	Accepted int `json:"accepted"`
}

// ControlTestRequest is the payload for transient reverse-control testing.
type ControlTestRequest struct {
	DatasourceID string          `json:"datasourceId"`
	QueryConfig  json.RawMessage `json:"queryConfig"`
	Params       DynamicParams   `json:"params,omitempty"`
}

// ControlTestResult describes a transient reverse-control test result.
type ControlTestResult struct {
	OK        bool   `json:"ok"`
	Message   string `json:"message"`
	Data      any    `json:"data,omitempty"`
	LatencyMs int64  `json:"latencyMs"`
}

// TestRequest is the payload for POST /api/v1/datasets/test.
type TestRequest struct {
	DatasourceID string            `json:"datasourceId"`
	QueryConfig  json.RawMessage   `json:"queryConfig"`
	Params       map[string]string `json:"params,omitempty"`
}

// TestByIDRequest is the optional payload for POST /api/v1/datasets/:id/test.
type TestByIDRequest struct {
	Params     map[string]string `json:"params,omitempty"`
	SyncSchema bool              `json:"syncSchema,omitempty"`
}

// MQTTSchemaSyncRequest is the payload for POST /api/v1/datasets/sync-mqtt-schema.
type MQTTSchemaSyncRequest struct {
	DatasourceID    string `json:"datasourceId" binding:"required"`
	Topic           string `json:"topic"`
	QoS             int    `json:"qos"`
	ResponsePath    string `json:"responsePath"`
	TransformScript string `json:"transformScript"`
}

// WebSocketSchemaSyncRequest is the payload for POST /api/v1/datasets/sync-websocket-schema.
type WebSocketSchemaSyncRequest struct {
	DatasourceID     string `json:"datasourceId" binding:"required"`
	SubscribeMessage string `json:"subscribeMessage"`
	ResponsePath     string `json:"responsePath"`
	TransformScript  string `json:"transformScript"`
}

// MQTTSchemaSyncResult is returned after sampling one MQTT message to infer schema.
type MQTTSchemaSyncResult struct {
	Payload   string        `json:"payload"`
	Data      any           `json:"data,omitempty"`
	DataShape string        `json:"dataShape"`
	Fields    []FieldSchema `json:"fields"`
	Message   string        `json:"message"`
}

// TestResult is returned by dataset test/preview endpoints.
type TestResult struct {
	OK        bool          `json:"ok"`
	DataShape string        `json:"dataShape"`
	Fields    []FieldSchema `json:"fields"`
	Data      any           `json:"data,omitempty"`
	RowCount  int           `json:"rowCount"`
	LatencyMs int64         `json:"latencyMs"`
	Message   string        `json:"message"`
}

func fieldSchemasEqual(a, b []FieldSchema) bool {
	if len(a) == 0 && len(b) == 0 {
		return true
	}
	return reflect.DeepEqual(a, b)
}
