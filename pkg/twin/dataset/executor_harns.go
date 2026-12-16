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
	RegisterExecutor(&HarnsGatewayExecutor{})
	RegisterExecutor(&HarnsCustomExecutor{dsType: datasource.TypeHarnsIoT})
}

// HarnsGatewayExecutor executes live variable queries against a Harns Gateway collection channel.
type HarnsGatewayExecutor struct {
	BaseExecutor
}

func (e *HarnsGatewayExecutor) Type() string { return datasource.TypeHarnsGateway }

func (e *HarnsGatewayExecutor) ValidateQuery(rawQuery json.RawMessage) (json.RawMessage, error) {
	var cfg HarnsGatewayConfig
	if err := json.Unmarshal(rawQuery, &cfg); err != nil {
		return nil, validation.New([]validation.FieldIssue{
			{Field: "queryConfig", MsgID: "validate.dataset_query_config_invalid"},
		})
	}
	cfg.CollectionID = strings.TrimSpace(cfg.CollectionID)
	cfg.CollectionName = strings.TrimSpace(cfg.CollectionName)
	cfg.DriverType = strings.TrimSpace(cfg.DriverType)
	cfg.DriverModel = strings.TrimSpace(cfg.DriverModel)
	normalized, _ := json.Marshal(cfg)
	return normalized, nil
}

func (e *HarnsGatewayExecutor) Execute(ctx context.Context, ds *datasource.Datasource, qRaw json.RawMessage, _ map[string]string) (any, string, error) {
	var dsCfg datasource.HarnsGatewayConfig
	if err := json.Unmarshal(ds.Config, &dsCfg); err != nil {
		return nil, "", fmt.Errorf("解析 Harns Gateway 数据源配置失败: %w", err)
	}
	var qCfg HarnsGatewayConfig
	if err := json.Unmarshal(qRaw, &qCfg); err != nil {
		return nil, "", fmt.Errorf("解析 Harns Gateway 数据集配置失败: %w", err)
	}
	if strings.TrimSpace(qCfg.CollectionID) == "" {
		return execSamplePayload(qRaw, "", datasource.TypeHarnsGateway)
	}

	token, err := harnsGatewayToken(ctx, dsCfg)
	if err != nil {
		return nil, "", err
	}
	vars, err := fetchGatewayCollectionVariables(ctx, dsCfg, strings.TrimSpace(qCfg.CollectionID), token)
	if err != nil {
		return nil, "", fmt.Errorf("查询采集通道点位数据失败: %w", err)
	}
	row := make(map[string]any, len(vars))
	for _, v := range vars {
		if strings.TrimSpace(v.Name) != "" {
			row[v.Name] = v.Value
		}
	}
	return row, fmt.Sprintf("采集通道实时数据获取成功（%d 个变量）", len(row)), nil
}

// HarnsCustomExecutor handles harnsIot custom dataset execution.
type HarnsCustomExecutor struct {
	BaseExecutor
	dsType string
}

func (e *HarnsCustomExecutor) Type() string { return e.dsType }

func (e *HarnsCustomExecutor) ValidateQuery(rawQuery json.RawMessage) (json.RawMessage, error) {
	var cfg HarnsIotConfig
	if err := json.Unmarshal(rawQuery, &cfg); err != nil {
		return nil, validation.New([]validation.FieldIssue{
			{Field: "queryConfig", MsgID: "validate.dataset_query_config_invalid"},
		})
	}
	cfg.ResponsePath = strings.TrimSpace(cfg.ResponsePath)
	normalized, _ := json.Marshal(cfg)
	return normalized, nil
}

func (e *HarnsCustomExecutor) Execute(_ context.Context, _ *datasource.Datasource, qRaw json.RawMessage, _ map[string]string) (any, string, error) {
	return execSamplePayload(qRaw, "", e.dsType)
}
