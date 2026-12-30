package dataset

import (
	"context"
	"encoding/json"
	"fmt"
	"strings"

	"harns-platform/pkg/twin/datasource"
	"harns-platform/pkg/twin/validation"
)

func init() {
	RegisterExecutor(&KafkaExecutor{})
}

// KafkaExecutor handles query validation, isolated/cached latest topic message sampling via
// the per-datasource multiplexed Kafka client (with samplePayload fallback), and cleanup hooks.
type KafkaExecutor struct {
	BaseExecutor
}

func (e *KafkaExecutor) Type() string { return datasource.TypeKafka }

func (e *KafkaExecutor) ValidateQuery(rawQuery json.RawMessage) (json.RawMessage, error) {
	var cfg KafkaQueryConfig
	if err := json.Unmarshal(rawQuery, &cfg); err != nil {
		return nil, validation.New([]validation.FieldIssue{
			{Field: "queryConfig", MsgID: "validate.dataset_query_config_invalid"},
		})
	}
	cfg.Topic = strings.TrimSpace(cfg.Topic)
	cfg.GroupID = strings.TrimSpace(cfg.GroupID)
	cfg.ResponsePath = strings.TrimSpace(cfg.ResponsePath)

	if cfg.Topic == "" {
		return nil, validation.New([]validation.FieldIssue{
			{Field: "queryConfig.topic", MsgID: "validate.dataset_kafka_topic_required"},
		})
	}
	normalized, _ := json.Marshal(cfg)
	return normalized, nil
}

func (e *KafkaExecutor) Execute(ctx context.Context, ds *datasource.Datasource, qRaw json.RawMessage, params map[string]string) (any, string, error) {
	var cfg KafkaQueryConfig
	if err := json.Unmarshal(qRaw, &cfg); err != nil {
		return nil, "", fmt.Errorf("解析 Kafka 数据集配置失败: %w", err)
	}
	topic := strings.TrimSpace(renderTemplate(cfg.Topic, params))
	if topic == "" {
		return nil, "", fmt.Errorf("Kafka 数据集必须配置 topic")
	}

	var dsCfg datasource.KafkaConfig
	if ds != nil && len(ds.Config) > 0 {
		_ = json.Unmarshal(ds.Config, &dsCfg)
	}
	if len(dsCfg.Brokers) == 0 {
		return execSamplePayload(qRaw, "topic", "Kafka")
	}

	snapshotKey := kafkaSnapshotKey(ds.ID, topic, cfg.ResponsePath, cfg.TransformScript)
	if snapshot, ok := kafkaSnapshotCache.Get(snapshotKey); ok {
		return snapshot, "Kafka 最新快照缓存", nil
	}

	msg, err := datasource.FetchKafkaTopicSample(ctx, ds, topic, datasource.DefaultKafkaProbeWait)
	if err != nil {
		return nil, "", err
	}
	if msg != nil {
		extracted, parseErr := decodeStreamPayload(msg.Payload, cfg.ResponsePath, cfg.TransformScript, map[string]any{
			"topic":     msg.Topic,
			"partition": msg.Partition,
			"offset":    msg.Offset,
			"value":     string(msg.Payload),
		})
		if parseErr != nil {
			return nil, "", parseErr
		}
		return extracted, fmt.Sprintf("Kafka 实时报文获取成功 (%s[%d]@%d)", msg.Topic, msg.Partition, msg.Offset), nil
	}

	if hasSamplePayload(cfg.SamplePayload) {
		data, _, sampleErr := execSamplePayload(qRaw, "topic", "Kafka")
		if sampleErr != nil {
			return nil, "", sampleErr
		}
		return data, fmt.Sprintf("Kafka 集群已连通（主题 %q 暂无消息），已使用 samplePayload 解析字段", topic), nil
	}
	return map[string]any{}, fmt.Sprintf("Kafka 集群已连通，主题 %q 暂无消息（可生产一条消息或填写 samplePayload 解析字段）", topic), nil
}

func (e *KafkaExecutor) OnUpdated(_ context.Context, oldD, newD *Dataset) error {
	if oldD != nil {
		datasource.UnpinKafkaDataset(oldD.DatasourceID, oldD.ID)
	}
	if newD != nil && (oldD == nil || newD.DatasourceID != oldD.DatasourceID) {
		datasource.UnpinKafkaDataset(newD.DatasourceID, newD.ID)
	}
	return nil
}

func (e *KafkaExecutor) OnStatusChanged(_ context.Context, d *Dataset, status int) error {
	if d != nil && status == StatusDisabled {
		datasource.UnpinKafkaDataset(d.DatasourceID, d.ID)
	}
	return nil
}

func (e *KafkaExecutor) OnDeleted(_ context.Context, d *Dataset) error {
	if d != nil {
		datasource.UnpinKafkaDataset(d.DatasourceID, d.ID)
	}
	return nil
}
