package dataset

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"strings"

	"harns-platform/pkg/twin/datasource"
	"harns-platform/pkg/twin/validation"
)

func init() {
	RegisterExecutor(&MQTTExecutor{})
}

// MQTTExecutor handles query validation, live/retained message sampling via the per-datasource
// multiplexed MQTT client (with samplePayload fallback), and subscription cleanup hooks.
type MQTTExecutor struct {
	BaseExecutor
}

func (e *MQTTExecutor) Type() string { return datasource.TypeMQTT }

func (e *MQTTExecutor) ValidateQuery(rawQuery json.RawMessage) (json.RawMessage, error) {
	var cfg MQTTQueryConfig
	if err := json.Unmarshal(rawQuery, &cfg); err != nil {
		return nil, validation.New([]validation.FieldIssue{
			{Field: "queryConfig", MsgID: "validate.dataset_query_config_invalid"},
		})
	}
	cfg.Topic = strings.TrimSpace(cfg.Topic)
	cfg.ResponsePath = strings.TrimSpace(cfg.ResponsePath)
	cfg.PayloadTemplate = strings.TrimSpace(cfg.PayloadTemplate)
	if cfg.QoS < 0 || cfg.QoS > 2 {
		cfg.QoS = 0
	}
	if cfg.Topic == "" {
		return nil, validation.New([]validation.FieldIssue{
			{Field: "queryConfig.topic", MsgID: "validate.dataset_mqtt_topic_required"},
		})
	}
	normalized, _ := json.Marshal(cfg)
	return normalized, nil
}

func (e *MQTTExecutor) Execute(ctx context.Context, ds *datasource.Datasource, qRaw json.RawMessage, params map[string]string) (any, string, error) {
	var cfg MQTTQueryConfig
	if err := json.Unmarshal(qRaw, &cfg); err != nil {
		return nil, "", fmt.Errorf("解析 MQTT 数据集配置失败: %w", err)
	}
	topic := strings.TrimSpace(renderTemplate(cfg.Topic, params))
	if topic == "" {
		return nil, "", fmt.Errorf("MQTT 数据集必须配置 topic")
	}

	var dsCfg datasource.MQTTConfig
	if ds != nil && len(ds.Config) > 0 {
		_ = json.Unmarshal(ds.Config, &dsCfg)
	}
	if strings.TrimSpace(dsCfg.BrokerURL) == "" {
		return execSamplePayload(qRaw, "topic", "MQTT")
	}

	msg, err := datasource.FetchMQTTTopicSample(ctx, ds, topic, cfg.QoS, datasource.DefaultMQTTProbeWait)
	if err != nil {
		return nil, "", err
	}
	if msg != nil {
		extracted, parseErr := decodeStreamPayload(msg.Payload, cfg.ResponsePath, cfg.TransformScript, map[string]any{
			"topic": msg.Topic,
			"value": string(msg.Payload),
		})
		if parseErr != nil {
			return nil, "", parseErr
		}
		return extracted, fmt.Sprintf("MQTT 实时报文获取成功 (%s)", msg.Topic), nil
	}

	if hasSamplePayload(cfg.SamplePayload) {
		data, _, sampleErr := execSamplePayload(qRaw, "topic", "MQTT")
		if sampleErr != nil {
			return nil, "", sampleErr
		}
		return data, fmt.Sprintf("MQTT Broker 已连通（主题 %q 暂无实时报文），已使用 samplePayload 解析字段", topic), nil
	}
	return map[string]any{}, fmt.Sprintf("MQTT Broker 已连通并订阅 %q，暂未收到实时报文（可发送一条报文或填写 samplePayload 解析字段）", topic), nil
}

func (e *MQTTExecutor) OnUpdated(_ context.Context, oldD, newD *Dataset) error {
	if oldD != nil {
		datasource.UnpinMQTTDataset(oldD.DatasourceID, oldD.ID)
	}
	if newD != nil && (oldD == nil || newD.DatasourceID != oldD.DatasourceID) {
		datasource.UnpinMQTTDataset(newD.DatasourceID, newD.ID)
	}
	return nil
}

func (e *MQTTExecutor) OnStatusChanged(_ context.Context, d *Dataset, status int) error {
	if d != nil && status == StatusDisabled {
		datasource.UnpinMQTTDataset(d.DatasourceID, d.ID)
	}
	return nil
}

func (e *MQTTExecutor) OnDeleted(_ context.Context, d *Dataset) error {
	if d != nil {
		datasource.UnpinMQTTDataset(d.DatasourceID, d.ID)
	}
	return nil
}

func hasSamplePayload(raw json.RawMessage) bool {
	trimmed := bytes.TrimSpace(raw)
	return len(trimmed) > 0 && !bytes.Equal(trimmed, []byte("null"))
}

func decodeStreamPayload(payload []byte, responsePath, transformScript string, plainFallback map[string]any) (any, error) {
	trimmed := bytes.TrimSpace(payload)
	if len(trimmed) == 0 {
		return ApplyTransformScript(plainFallback, transformScript)
	}
	dec := json.NewDecoder(bytes.NewReader(trimmed))
	dec.UseNumber()
	var parsed any
	if err := dec.Decode(&parsed); err != nil {
		if strings.TrimSpace(responsePath) != "" {
			return nil, fmt.Errorf("实时报文不是合法 JSON，无法按 responsePath(%q) 提取: %w", responsePath, err)
		}
		return ApplyTransformScript(plainFallback, transformScript)
	}
	return extractAndTransformPayload(parsed, responsePath, transformScript)
}
