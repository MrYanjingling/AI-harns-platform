package dataset

import (
	"context"
	"encoding/json"
	"strings"

	"harns-platform/pkg/twin/datasource"
	"harns-platform/pkg/twin/validation"
)

func init() {
	RegisterExecutor(&WebSocketExecutor{})
}

// WebSocketExecutor handles query validation, sample parsing, and future subscription lifecycle for WebSocket datasets.
type WebSocketExecutor struct {
	BaseExecutor
}

func (e *WebSocketExecutor) Type() string { return datasource.TypeWebSocket }

func (e *WebSocketExecutor) ValidateQuery(rawQuery json.RawMessage) (json.RawMessage, error) {
	var cfg WebSocketQueryConfig
	if err := json.Unmarshal(rawQuery, &cfg); err != nil {
		return nil, validation.New([]validation.FieldIssue{
			{Field: "queryConfig", MsgID: "validate.dataset_query_config_invalid"},
		})
	}
	cfg.Channel = strings.TrimSpace(cfg.Channel)
	cfg.ResponsePath = strings.TrimSpace(cfg.ResponsePath)
	normalized, _ := json.Marshal(cfg)
	return normalized, nil
}

func (e *WebSocketExecutor) Execute(_ context.Context, _ *datasource.Datasource, qRaw json.RawMessage, _ map[string]string) (any, string, error) {
	return execSamplePayload(qRaw, "", "WebSocket")
}
