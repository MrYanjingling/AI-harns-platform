package dataset

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strconv"
	"strings"

	"harns-platform/pkg/twin/apis/response"
	"harns-platform/pkg/twin/datasource"
	"harns-platform/pkg/twin/hgtoken"
	"harns-platform/pkg/twin/logging"
)

type gatewayActionItemPayload struct {
	Name  string `json:"name"`
	Value string `json:"value"`
}

type gatewayActionRequestPayload struct {
	Actions []gatewayActionItemPayload `json:"actions"`
}

type gatewayErrorEnvelope struct {
	Code    int    `json:"code"`
	Message string `json:"message"`
	Errors  []struct {
		Field   string `json:"field"`
		Message string `json:"message"`
	} `json:"errors"`
	Data json.RawMessage `json:"data"`
}

// ControlByID executes a reverse-control write command against the underlying datasource of a dataset.
// Currently supported for type == "harnsGateway" (forwards to Harns Gateway PUT /api/v1/collections/:id/action).
func (s *Service) ControlByID(ctx context.Context, id string, req ControlRequest, operator string) (*ControlResult, error) {
	defer logging.Trace("dataset.ControlByID", "id", id, "actionCount", len(req.Actions), "operator", operator)()

	id = strings.TrimSpace(id)
	if id == "" {
		return nil, response.ErrBadRequestI18n("dataset.id_required")
	}
	if len(req.Actions) == 0 {
		return nil, response.ErrBadRequest("下发控制点位列表不能为空")
	}

	d, err := s.store.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}
	if d.Status != StatusEnabled {
		return nil, response.ErrBadRequest("数据集已禁用，无法下发控制")
	}

	ds, err := s.dsSvc.GetByID(ctx, d.DatasourceID)
	if err != nil {
		return nil, err
	}
	if ds.Status != datasource.StatusEnabled {
		return nil, response.ErrBadRequest("所属数据源未启用或连接异常，无法下发控制")
	}

	switch d.Type {
	case datasource.TypeHarnsGateway:
		return s.controlHarnsGateway(ctx, d, ds, req.Actions, operator)
	default:
		return nil, response.ErrBadRequest(fmt.Sprintf("数据集类型 %s 暂不支持点位反控", d.Type))
	}
}

func (s *Service) controlHarnsGateway(
	ctx context.Context,
	d *Dataset,
	ds *datasource.Datasource,
	items []ControlActionItem,
	operator string,
) (*ControlResult, error) {
	var dsCfg datasource.HarnsGatewayConfig
	if err := json.Unmarshal(ds.Config, &dsCfg); err != nil {
		return nil, response.ErrBadRequest(fmt.Sprintf("解析 Harns Gateway 数据源配置失败: %v", err))
	}
	var qCfg HarnsGatewayConfig
	if err := json.Unmarshal(d.QueryConfig, &qCfg); err != nil {
		return nil, response.ErrBadRequest(fmt.Sprintf("解析 Harns Gateway 数据集配置失败: %v", err))
	}
	collectionID := strings.TrimSpace(qCfg.CollectionID)
	if collectionID == "" {
		return nil, response.ErrBadRequest("数据集未绑定网关采集通道 (collectionId)")
	}

	fieldByName := make(map[string]FieldSchema, len(d.FieldsSchema))
	for _, f := range d.FieldsSchema {
		key := strings.TrimSpace(f.FieldKey)
		if key != "" {
			fieldByName[key] = f
		}
	}

	seen := make(map[string]struct{}, len(items))
	gwActions := make([]gatewayActionItemPayload, 0, len(items))
	for _, it := range items {
		name := strings.TrimSpace(it.Name)
		if name == "" {
			return nil, response.ErrBadRequest("下发点位名称不能为空")
		}
		if _, dup := seen[name]; dup {
			return nil, response.ErrBadRequest(fmt.Sprintf("下发点位 %q 重复", name))
		}
		seen[name] = struct{}{}

		var schema *FieldSchema
		if f, ok := fieldByName[name]; ok {
			if f.AccessMode == "r" || (f.AccessMode != "" && !f.Writable) {
				return nil, response.ErrBadRequest(fmt.Sprintf("点位 %q 为只读变量，不支持反控写入", name))
			}
			fCopy := f
			schema = &fCopy
		}

		formatted, fmtErr := formatHarnsGatewayActionValue(it.Value, schema)
		if fmtErr != nil {
			return nil, response.ErrBadRequest(fmt.Sprintf("点位 %q 下发值无效: %v", name, fmtErr))
		}
		gwActions = append(gwActions, gatewayActionItemPayload{
			Name:  name,
			Value: formatted,
		})
	}

	targetURL := datasource.ResolveHarnsGatewayURL(
		dsCfg.ServerURL,
		fmt.Sprintf("/api/v1/collections/%s/action", collectionID),
	)
	payloadBytes, err := json.Marshal(gatewayActionRequestPayload{Actions: gwActions})
	if err != nil {
		return nil, response.ErrInternal("序列化反控请求失败")
	}

	token, err := harnsGatewayToken(ctx, dsCfg)
	if err != nil {
		return nil, response.ErrBadRequest(err.Error())
	}

	res, status, err := doGatewayActionPut(ctx, dsCfg, targetURL, token, payloadBytes)
	if err != nil && (status == http.StatusUnauthorized || status == http.StatusForbidden) && currentHarnsGatewaySigner() != nil {
		// Retry once with a freshly signed token if the gateway rejected the cached token.
		invalidateHarnsGatewayToken(dsCfg.ServerURL)
		if freshToken, tokErr := harnsGatewayToken(ctx, dsCfg); tokErr == nil && freshToken != "" {
			res, _, err = doGatewayActionPut(ctx, dsCfg, targetURL, freshToken, payloadBytes)
		}
	}
	if err != nil {
		logging.WarnS("harnsGateway reverse control failed",
			"datasetId", d.ID,
			"collectionId", collectionID,
			"operator", operator,
			"err", err,
		)
		return nil, response.ErrBadRequest(err.Error())
	}

	logging.InfoS("harnsGateway reverse control succeeded",
		"datasetId", d.ID,
		"collectionId", collectionID,
		"accepted", res.Accepted,
		"operator", operator,
	)

	// Immediately wake any active WebSocket stream subscribers for this dataset
	// so every connected canvas receives the fresh variable snapshot right away.
	triggerHarnsGatewayStreamPoll(d.ID)

	return res, nil
}

func isNumericGatewaySchema(rawDT, valType string) bool {
	if valType == "number" {
		return true
	}
	switch {
	case strings.Contains(rawDT, "int"),
		strings.Contains(rawDT, "uint"),
		strings.Contains(rawDT, "float"),
		strings.Contains(rawDT, "double"),
		strings.Contains(rawDT, "number"),
		strings.Contains(rawDT, "word"),
		strings.Contains(rawDT, "decimal"),
		strings.Contains(rawDT, "real"):
		return true
	default:
		return false
	}
}

func formatHarnsGatewayActionValue(val any, schema *FieldSchema) (string, error) {
	if val == nil {
		return "", fmt.Errorf("值不能为空")
	}
	rawDT := ""
	valType := ""
	if schema != nil {
		rawDT = strings.ToLower(strings.TrimSpace(schema.RawDataType))
		valType = strings.ToLower(strings.TrimSpace(schema.ValueType))
	}

	// Gateway "bit" variables strictly require "0" or "1".
	if rawDT == "bit" {
		b, ok := parseLooseBool(val)
		if !ok {
			return "", fmt.Errorf("bit 类型需要布尔值或 0/1")
		}
		if b {
			return "1", nil
		}
		return "0", nil
	}

	// Gateway "bool" variables accept "true"/"false" (or "1"/"0").
	if strings.Contains(rawDT, "bool") || valType == "boolean" {
		if b, ok := parseLooseBool(val); ok {
			if b {
				return "true", nil
			}
			return "false", nil
		}
	}

	// Numeric gateway variables require decimal strings; convert boolean inputs to 1/0.
	if isNumericGatewaySchema(rawDT, valType) {
		if b, ok := val.(bool); ok {
			if b {
				return "1", nil
			}
			return "0", nil
		}
	}

	switch v := val.(type) {
	case bool:
		if v {
			return "true", nil
		}
		return "false", nil
	case json.Number:
		s := strings.TrimSpace(v.String())
		if s == "" {
			return "", fmt.Errorf("数值不能为空")
		}
		return s, nil
	case float64:
		return strconv.FormatFloat(v, 'f', -1, 64), nil
	case float32:
		return strconv.FormatFloat(float64(v), 'f', -1, 32), nil
	case int:
		return strconv.Itoa(v), nil
	case int64:
		return strconv.FormatInt(v, 10), nil
	case uint64:
		return strconv.FormatUint(v, 10), nil
	case string:
		s := strings.TrimSpace(v)
		if s == "" && !strings.Contains(rawDT, "str") && valType != "string" {
			return "", fmt.Errorf("值不能为空")
		}
		return s, nil
	default:
		s := strings.TrimSpace(fmt.Sprint(v))
		if s == "" {
			return "", fmt.Errorf("值不能为空")
		}
		return s, nil
	}
}

func parseLooseBool(val any) (bool, bool) {
	switch v := val.(type) {
	case bool:
		return v, true
	case json.Number:
		if n, err := v.Float64(); err == nil {
			return n != 0, true
		}
		return false, false
	case float64:
		return v != 0, true
	case float32:
		return v != 0, true
	case int:
		return v != 0, true
	case int64:
		return v != 0, true
	case string:
		switch strings.ToLower(strings.TrimSpace(v)) {
		case "true", "1", "on", "yes":
			return true, true
		case "false", "0", "off", "no":
			return false, true
		default:
			return false, false
		}
	default:
		return false, false
	}
}

func doGatewayActionPut(
	ctx context.Context,
	cfg datasource.HarnsGatewayConfig,
	targetURL, token string,
	payload []byte,
) (*ControlResult, int, error) {
	httpCfg := datasource.HTTPConfig{
		BaseURL:       cfg.ServerURL,
		TimeoutMs:     cfg.TimeoutMs,
		SkipTLSVerify: &cfg.SkipTLSVerify,
		Headers:       cfg.Headers,
	}
	client := datasource.BuildHTTPClient(httpCfg)
	req, err := http.NewRequestWithContext(ctx, http.MethodPut, targetURL, bytes.NewReader(payload))
	if err != nil {
		return nil, 0, err
	}
	req.Header.Set("Content-Type", "application/json")
	datasource.ApplyHTTPAuth(req, httpCfg)
	if strings.TrimSpace(token) != "" {
		req.Header.Set(hgtoken.HeaderName, token)
	}

	resp, err := client.Do(req)
	if err != nil {
		return nil, 0, fmt.Errorf("请求网关反控接口失败: %w", err)
	}
	defer func() { _ = resp.Body.Close() }()

	body, err := io.ReadAll(io.LimitReader(resp.Body, maxHTTPBodyBytes))
	if err != nil {
		return nil, resp.StatusCode, fmt.Errorf("读取网关反控响应失败: %w", err)
	}

	var env gatewayErrorEnvelope
	hasEnv := json.Unmarshal(body, &env) == nil && (env.Code != 0 || env.Message != "" || len(env.Errors) > 0 || len(env.Data) > 0)

	if resp.StatusCode < 200 || resp.StatusCode >= 300 || (hasEnv && env.Code != 0 && env.Code != 200) {
		if hasEnv {
			if len(env.Errors) > 0 && strings.TrimSpace(env.Errors[0].Message) != "" {
				return nil, resp.StatusCode, fmt.Errorf("%s", strings.TrimSpace(env.Errors[0].Message))
			}
			if strings.TrimSpace(env.Message) != "" {
				return nil, resp.StatusCode, fmt.Errorf("%s", strings.TrimSpace(env.Message))
			}
		}
		return nil, resp.StatusCode, fmt.Errorf("网关反控失败 (状态码 %d)", resp.StatusCode)
	}

	out := &ControlResult{Accepted: 1}
	if hasEnv && len(env.Data) > 0 {
		_ = json.Unmarshal(env.Data, out)
	} else if len(body) > 0 {
		_ = json.Unmarshal(body, out)
	}
	return out, resp.StatusCode, nil
}
