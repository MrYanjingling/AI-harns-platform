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
	RegisterExecutor(&HarnsIoTExecutor{})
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
	ctx = datasource.WithDatasourceID(ctx, ds.ID)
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

// HarnsIoTExecutor executes live device shadow & feature queries against a Harns IoT Platform ThingModel.
type HarnsIoTExecutor struct {
	BaseExecutor
}

func (e *HarnsIoTExecutor) Type() string { return datasource.TypeHarnsIoT }

func (e *HarnsIoTExecutor) ValidateQuery(rawQuery json.RawMessage) (json.RawMessage, error) {
	var cfg HarnsIotConfig
	if err := json.Unmarshal(rawQuery, &cfg); err != nil {
		return nil, validation.New([]validation.FieldIssue{
			{Field: "queryConfig", MsgID: "validate.dataset_query_config_invalid"},
		})
	}
	cfg.ThingModelID = strings.TrimSpace(cfg.ThingModelID)
	cfg.ThingModelKey = strings.TrimSpace(cfg.ThingModelKey)
	cfg.ThingModelName = strings.TrimSpace(cfg.ThingModelName)
	cfg.TestDeviceKey = strings.TrimSpace(cfg.TestDeviceKey)
	cfg.ResponsePath = strings.TrimSpace(cfg.ResponsePath)
	normalized, _ := json.Marshal(cfg)
	return normalized, nil
}

func (e *HarnsIoTExecutor) Execute(ctx context.Context, ds *datasource.Datasource, qRaw json.RawMessage, params map[string]string) (any, string, error) {
	ctx = datasource.WithDatasourceID(ctx, ds.ID)
	var dsCfg datasource.HarnsIoTConfig
	if err := json.Unmarshal(ds.Config, &dsCfg); err != nil {
		return nil, "", fmt.Errorf("解析 Harns IoT 数据源配置失败: %w", err)
	}
	var qCfg HarnsIotConfig
	if err := json.Unmarshal(qRaw, &qCfg); err != nil {
		return nil, "", fmt.Errorf("解析 Harns IoT 数据集配置失败: %w", err)
	}
	tmID := strings.TrimSpace(qCfg.ThingModelID)
	if tmID == "" {
		return execSamplePayload(qRaw, "", datasource.TypeHarnsIoT)
	}

	reqDeviceKey := strings.TrimSpace(params["deviceKey"])
	reqThingID := strings.TrimSpace(params["thingId"])
	if reqDeviceKey == "" && reqThingID == "" {
		reqDeviceKey = strings.TrimSpace(qCfg.TestDeviceKey)
	}

	devices, err := fetchHarnsIoTDevices(ctx, dsCfg, tmID, "")
	if err != nil {
		return nil, "", err
	}
	if reqDeviceKey == harnsIoTAllDevicesKey {
		rows := fetchHarnsIoTAllDeviceSnapshots(ctx, dsCfg, devices)
		return rows, fmt.Sprintf("物模型全部设备实时数据获取成功（共 %d 台设备）", len(rows)), nil
	}
	if len(devices) == 0 {
		return map[string]any{}, "该物模型下暂无关联设备，添加设备后即可读取实时影子数据", nil
	}

	target := selectTargetIoTDevice(devices, reqDeviceKey, reqThingID)
	if reqDeviceKey != "" && target != nil && target.DeviceKey != reqDeviceKey {
		return nil, "", fmt.Errorf("未在该物模型下找到设备 %s", reqDeviceKey)
	}
	if target == nil {
		return map[string]any{}, "该物模型下暂无可用设备", nil
	}

	props, _, err := fetchHarnsIoTDeviceShadowValues(ctx, dsCfg, target.ID)
	if err != nil {
		return nil, "", err
	}
	if strings.TrimSpace(qCfg.ResponsePath) != "" {
		extracted, pErr := ExtractByPath(props, strings.TrimSpace(qCfg.ResponsePath))
		if pErr != nil {
			return nil, "", pErr
		}
		return extracted, fmt.Sprintf("设备 %s (%s) 实时影子获取成功", target.DeviceName, target.DeviceKey), nil
	}
	return props, fmt.Sprintf("设备 %s (%s) 实时影子获取成功（%d 个属性）", target.DeviceName, target.DeviceKey, len(props)), nil
}
