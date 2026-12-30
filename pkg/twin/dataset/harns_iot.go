package dataset

import (
	"bytes"
	"context"
	"crypto/sha256"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"sort"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/oklog/ulid/v2"

	"harns-platform/pkg/twin/apis/response"
	"harns-platform/pkg/twin/datasource"
	"harns-platform/pkg/twin/iottoken"
	"harns-platform/pkg/twin/logging"
)

const (
	harnsIoTPageSize       = 100
	harnsIoTMaxDevicePages = 10
	harnsIoTAllDevicesKey  = "__all__"
)

type iotThingModelSummary struct {
	ID            string `json:"id"`
	ThingModelKey string `json:"thingModelKey"`
	Name          string `json:"name"`
	Description   string `json:"description"`
	PropertyCount int    `json:"propertyCount"`
}

type iotDataTypeDetail struct {
	Type     string `json:"type"`
	Unit     string `json:"unit"`
	UnitName string `json:"unitName"`
}

type iotPropertyItem struct {
	Identifier  string            `json:"identifier"`
	Name        string            `json:"name"`
	DataType    iotDataTypeDetail `json:"dataType"`
	RWFlag      string            `json:"rwFlag"`
	Description string            `json:"description"`
}

type iotFeatureItem struct {
	Identifier  string            `json:"identifier"`
	Name        string            `json:"name"`
	DataType    iotDataTypeDetail `json:"dataType"`
	Description string            `json:"description"`
}

type iotThingModelDetail struct {
	iotThingModelSummary
	Properties []iotPropertyItem `json:"properties"`
	Features   []iotFeatureItem  `json:"features"`
}

type iotShadowProperty struct {
	Identifier   string          `json:"identifier"`
	Name         string          `json:"name"`
	RWFlag       string          `json:"rwFlag"`
	Value        json.RawMessage `json:"value"`
	DesiredValue json.RawMessage `json:"desiredValue"`
}

type iotShadowResponse struct {
	ThingID    string          `json:"thingId"`
	Version    int64           `json:"version"`
	Timestamp  int64           `json:"timestamp"`
	Properties json.RawMessage `json:"properties"`
}

// SyncDatasourceDatasets dispatches dataset synchronization based on the datasource type.
func (s *Service) SyncDatasourceDatasets(ctx context.Context, ds *datasource.Datasource, operator string) (datasource.SyncResult, error) {
	if ds == nil {
		return datasource.SyncResult{}, response.ErrBadRequestI18n("datasource.id_required")
	}
	switch ds.Type {
	case datasource.TypeHarnsGateway:
		return s.SyncHarnsGatewayCollections(ctx, ds, operator)
	case datasource.TypeHarnsIoT:
		return s.SyncHarnsIoTThingModels(ctx, ds, operator)
	case datasource.TypeMQTT:
		return s.SyncMQTTDatasourceSchemas(ctx, ds, operator)
	default:
		return datasource.SyncResult{}, response.ErrBadRequestI18n("datasource.sync_not_supported")
	}
}

// SyncHarnsIoTThingModels fetches all ThingModels from a Harns IoT Platform datasource
// and upserts one dataset per ThingModel (1 ThingModel = 1 Dataset, properties/features -> fieldsSchema).
func (s *Service) SyncHarnsIoTThingModels(ctx context.Context, ds *datasource.Datasource, operator string) (datasource.SyncResult, error) {
	ctx = datasource.WithDatasourceID(ctx, ds.ID)
	defer logging.Trace("dataset.SyncHarnsIoTThingModels", "datasourceId", ds.ID, "operator", operator)()
	var cfg datasource.HarnsIoTConfig
	if err := json.Unmarshal(ds.Config, &cfg); err != nil {
		return datasource.SyncResult{}, fmt.Errorf("解析 Harns IoT 数据源配置失败: %w", err)
	}

	models, err := fetchHarnsIoTThingModels(ctx, cfg)
	if err != nil {
		return datasource.SyncResult{}, err
	}

	res := datasource.SyncResult{}
	for _, tm := range models {
		tmID := strings.TrimSpace(tm.ID)
		if tmID == "" {
			continue
		}
		detail, dErr := fetchHarnsIoTThingModelDetail(ctx, cfg, tmID)
		if dErr != nil {
			logging.WarnS("fetch harnsIot thingModel detail failed",
				"datasourceId", ds.ID, "thingModelId", tmID, "err", dErr)
		}
		if detail == nil {
			logging.WarnS("skip harnsIot thingModel sync because detail fetch failed",
				"datasourceId", ds.ID, "thingModelId", tmID, "err", dErr)
			continue
		}
		fields := buildIoTThingModelFields(detail)
		if strings.TrimSpace(tm.Name) == "" {
			tm.Name = detail.Name
		}
		if strings.TrimSpace(tm.ThingModelKey) == "" {
			tm.ThingModelKey = detail.ThingModelKey
		}
		if strings.TrimSpace(tm.Description) == "" {
			tm.Description = detail.Description
		}

		dsName := strings.TrimSpace(tm.Name)
		if dsName == "" {
			dsName = strings.TrimSpace(tm.ThingModelKey)
		}
		if dsName == "" {
			dsName = tmID
		}
		desc := strings.TrimSpace(tm.Description)
		if desc == "" && strings.TrimSpace(tm.ThingModelKey) != "" {
			desc = fmt.Sprintf("物模型 %s", strings.TrimSpace(tm.ThingModelKey))
		}

		existing, err := s.store.GetByThingModelRef(ctx, ds.ID, tmID)
		if err != nil {
			return res, err
		}

		qCfg := HarnsIotConfig{
			ThingModelID:   tmID,
			ThingModelKey:  strings.TrimSpace(tm.ThingModelKey),
			ThingModelName: dsName,
		}
		if existing != nil {
			var prevCfg HarnsIotConfig
			if json.Unmarshal(existing.QueryConfig, &prevCfg) == nil {
				qCfg.TestDeviceKey = prevCfg.TestDeviceKey
				qCfg.TransformScript = prevCfg.TransformScript
				qCfg.ResponsePath = prevCfg.ResponsePath
			}
		}
		qCfgBytes, _ := json.Marshal(qCfg)

		if existing != nil {
			metadataChanged := existing.Name != dsName ||
				existing.Purpose != PurposeBoth ||
				existing.DataShape != DataShapeObject ||
				string(existing.QueryConfig) != string(qCfgBytes) ||
				existing.Description != desc
			fieldsChanged := !fieldSchemasEqual(existing.FieldsSchema, fields)
			if metadataChanged {
				existing.Name = dsName
				existing.Purpose = PurposeBoth
				existing.DataShape = DataShapeObject
				existing.QueryConfig = qCfgBytes
				existing.Description = desc
				existing.UpdatedBy = operator
				if err := s.store.Update(ctx, existing); err != nil {
					return res, err
				}
			}
			if fieldsChanged {
				if err := s.store.ReplaceFields(ctx, existing.ID, fields); err != nil {
					return res, err
				}
			}
			res.Updated++
		} else {
			d := &Dataset{
				ID:                ulid.Make().String(),
				DatasourceID:      ds.ID,
				Name:              dsName,
				Type:              datasource.TypeHarnsIoT,
				Purpose:           PurposeBoth,
				DataShape:         DataShapeObject,
				RefreshIntervalMs: DefaultDatasetRefreshIntervalMs,
				Status:            StatusEnabled,
				QueryConfig:       qCfgBytes,
				FieldsSchema:      fields,
				Description:       desc,
				CreatedBy:         operator,
				UpdatedBy:         operator,
			}
			if err := s.store.Create(ctx, d); err != nil {
				return res, err
			}
			res.Created++
		}
		res.Synced++
	}
	res.Message = fmt.Sprintf("同步物模型完成，新增 %d 个，更新 %d 个", res.Created, res.Updated)
	return res, nil
}

// ListDatasetDevices returns the live IoT devices belonging to a harnsIot dataset's ThingModel.
func (s *Service) ListDatasetDevices(ctx context.Context, datasetID, keyword string) ([]IoTDeviceItem, error) {
	defer logging.Trace("dataset.ListDatasetDevices", "datasetId", datasetID, "keyword", keyword)()
	if err := s.checkDataQueryGuard(); err != nil {
		return nil, err
	}
	id := strings.TrimSpace(datasetID)
	if id == "" {
		return nil, response.ErrBadRequestI18n("dataset.id_required")
	}
	d, err := s.store.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}
	if d.Type != datasource.TypeHarnsIoT {
		return []IoTDeviceItem{}, nil
	}
	ds, err := s.dsSvc.GetByID(ctx, d.DatasourceID)
	if err != nil {
		return nil, err
	}
	var dsCfg datasource.HarnsIoTConfig
	if err := json.Unmarshal(ds.Config, &dsCfg); err != nil {
		return nil, response.ErrBadRequest(fmt.Sprintf("解析 Harns IoT 数据源配置失败: %v", err))
	}
	var qCfg HarnsIotConfig
	if err := json.Unmarshal(d.QueryConfig, &qCfg); err != nil {
		return nil, response.ErrBadRequest(fmt.Sprintf("解析 Harns IoT 数据集配置失败: %v", err))
	}
	tmID := strings.TrimSpace(qCfg.ThingModelID)
	if tmID == "" {
		return []IoTDeviceItem{}, nil
	}
	items, err := fetchHarnsIoTDevices(ctx, dsCfg, tmID, strings.TrimSpace(keyword))
	if err != nil {
		return nil, response.ErrBadRequest(err.Error())
	}
	return items, nil
}

func buildIoTThingModelFields(detail *iotThingModelDetail) []FieldSchema {
	if detail == nil {
		return []FieldSchema{}
	}
	fields := make([]FieldSchema, 0, len(detail.Properties)+len(detail.Features))
	seen := make(map[string]struct{}, len(detail.Properties)+len(detail.Features))

	for _, p := range detail.Properties {
		key := strings.TrimSpace(p.Identifier)
		if key == "" {
			continue
		}
		if _, dup := seen[key]; dup {
			continue
		}
		seen[key] = struct{}{}

		name := strings.TrimSpace(p.Name)
		if name == "" {
			name = key
		}
		unit := strings.TrimSpace(p.DataType.Unit)
		if unit == "" {
			unit = strings.TrimSpace(p.DataType.UnitName)
		}
		accessMode := normalizeGatewayAccessMode(p.RWFlag)
		if accessMode == "" {
			accessMode = "r"
		}
		rawType := strings.TrimSpace(p.DataType.Type)
		fields = append(fields, FieldSchema{
			FieldKey:    key,
			FieldName:   name,
			ValueType:   mapIoTDataType(rawType),
			RawDataType: rawType,
			AccessMode:  accessMode,
			Writable:    accessMode == "w" || accessMode == "rw",
			Unit:        unit,
		})
	}

	for _, f := range detail.Features {
		key := strings.TrimSpace(f.Identifier)
		if key == "" {
			continue
		}
		if _, dup := seen[key]; dup {
			continue
		}
		seen[key] = struct{}{}

		name := strings.TrimSpace(f.Name)
		if name == "" {
			name = key
		}
		unit := strings.TrimSpace(f.DataType.Unit)
		if unit == "" {
			unit = strings.TrimSpace(f.DataType.UnitName)
		}
		rawType := strings.TrimSpace(f.DataType.Type)
		fields = append(fields, FieldSchema{
			FieldKey:    key,
			FieldName:   name,
			ValueType:   mapIoTDataType(rawType),
			RawDataType: rawType,
			AccessMode:  "r",
			Writable:    false,
			Unit:        unit,
		})
	}

	return fields
}

func mapIoTDataType(dt string) string {
	switch strings.ToLower(strings.TrimSpace(dt)) {
	case "int", "long", "float", "double", "enum":
		return "number"
	case "bool", "boolean":
		return "boolean"
	case "array":
		return "array"
	case "struct", "object":
		return "object"
	default:
		return "string"
	}
}

const hiotTokenCacheTTL = 58 * time.Minute

type hiotTokenCacheEntry struct {
	token     string
	expiresAt time.Time
}

var (
	hiotTokenMu    sync.Mutex
	hiotTokenCache = make(map[string]hiotTokenCacheEntry)
)

func hiotTokenCacheKey(cfg datasource.HarnsIoTConfig) string {
	base := strings.TrimRight(strings.TrimSpace(cfg.ServerURL), "/")
	clientID := strings.TrimSpace(cfg.ClientID)
	secret := strings.TrimSpace(cfg.ClientSecret)
	if base == "" || clientID == "" || secret == "" {
		return ""
	}
	return fmt.Sprintf("%s|%s|%x", base, clientID, sha256.Sum256([]byte(secret)))
}

func harnsIoTToken(cfg datasource.HarnsIoTConfig) (string, error) {
	clientID := strings.TrimSpace(cfg.ClientID)
	secret := strings.TrimSpace(cfg.ClientSecret)
	if clientID == "" || secret == "" {
		return "", fmt.Errorf("Harns IoT 未配置 clientId 或 clientSecret")
	}
	key := hiotTokenCacheKey(cfg)
	now := time.Now()
	if key != "" {
		hiotTokenMu.Lock()
		entry, ok := hiotTokenCache[key]
		hiotTokenMu.Unlock()
		if ok && now.Before(entry.expiresAt) {
			return entry.token, nil
		}
	}
	token, err := iottoken.Sign(clientID, secret)
	if err != nil {
		return "", fmt.Errorf("生成 Harns IoT API Token 失败: %w", err)
	}
	ttl := iottoken.DefaultTTL
	if ttl > hiotTokenCacheTTL {
		ttl = hiotTokenCacheTTL
	}
	if ttl > 0 && key != "" {
		hiotTokenMu.Lock()
		hiotTokenCache[key] = hiotTokenCacheEntry{token: token, expiresAt: now.Add(ttl)}
		hiotTokenMu.Unlock()
	}
	return token, nil
}

func invalidateHarnsIoTToken(cfg datasource.HarnsIoTConfig) {
	key := hiotTokenCacheKey(cfg)
	if key == "" {
		return
	}
	hiotTokenMu.Lock()
	delete(hiotTokenCache, key)
	hiotTokenMu.Unlock()
}

func doHarnsIoTGet(ctx context.Context, cfg datasource.HarnsIoTConfig, subPath string, query url.Values) (json.RawMessage, error) {
	httpCfg := datasource.HTTPConfig{
		BaseURL:   cfg.ServerURL,
		TimeoutMs: cfg.TimeoutMs,
		TLS:       cfg.TLS,
		Headers:   cfg.Headers,
	}
	client, clientErr := datasource.BuildHTTPClientForContext(ctx, httpCfg)
	if clientErr != nil {
		return nil, fmt.Errorf("Harns IoT TLS 配置无效: %w", clientErr)
	}
	targetURL := datasource.ResolveHarnsGatewayURL(cfg.ServerURL, subPath)
	if len(query) > 0 {
		sep := "?"
		if strings.Contains(targetURL, "?") {
			sep = "&"
		}
		targetURL += sep + query.Encode()
	}

	for attempt := 0; attempt < 2; attempt++ {
		token, err := harnsIoTToken(cfg)
		if err != nil {
			return nil, err
		}
		req, err := http.NewRequestWithContext(ctx, http.MethodGet, targetURL, nil)
		if err != nil {
			return nil, err
		}
		datasource.ApplyHTTPAuth(req, httpCfg)
		if token != "" {
			req.Header.Set(iottoken.HeaderName, token)
		}
		resp, err := client.Do(req)
		if err != nil {
			return nil, err
		}
		body, readErr := io.ReadAll(io.LimitReader(resp.Body, maxHTTPBodyBytes))
		_ = resp.Body.Close()
		if readErr != nil {
			return nil, readErr
		}

		if resp.StatusCode == http.StatusUnauthorized && attempt == 0 {
			invalidateHarnsIoTToken(cfg)
			continue
		}
		if resp.StatusCode < 200 || resp.StatusCode >= 300 {
			var errEnv gatewayEnvelope
			if json.Unmarshal(body, &errEnv) == nil && strings.TrimSpace(errEnv.Message) != "" {
				return nil, fmt.Errorf("Harns IoT 响应异常 (%d): %s", resp.StatusCode, errEnv.Message)
			}
			return nil, fmt.Errorf("Harns IoT 响应异常 (状态码 %d)", resp.StatusCode)
		}
		var env gatewayEnvelope
		if err := json.Unmarshal(body, &env); err == nil && (env.Code != 0 || len(env.Data) > 0) {
			if env.Code != 0 && env.Code != 200 {
				return nil, fmt.Errorf("Harns IoT 返回业务错误 (%d): %s", env.Code, env.Message)
			}
			return env.Data, nil
		}
		return body, nil
	}
	return nil, fmt.Errorf("Harns IoT 认证已过期")
}

func fetchHarnsIoTThingModels(ctx context.Context, cfg datasource.HarnsIoTConfig) ([]iotThingModelSummary, error) {
	all := make([]iotThingModelSummary, 0)
	for page := 1; page <= harnsIoTMaxDevicePages; page++ {
		q := url.Values{}
		q.Set("page", strconv.Itoa(page))
		q.Set("pageSize", strconv.Itoa(harnsIoTPageSize))
		raw, err := doHarnsIoTGet(ctx, cfg, "/api/v1/iot/thingModels", q)
		if err != nil {
			return nil, fmt.Errorf("拉取 Harns IoT 物模型列表失败: %w", err)
		}
		items, total, err := decodeGatewayPage[iotThingModelSummary](raw)
		if err != nil {
			return nil, fmt.Errorf("解析物模型列表失败: %w", err)
		}
		all = append(all, items...)
		if len(items) == 0 || (total > 0 && len(all) >= total) || len(items) < harnsIoTPageSize {
			break
		}
	}
	return all, nil
}

func fetchHarnsIoTThingModelDetail(ctx context.Context, cfg datasource.HarnsIoTConfig, thingModelID string) (*iotThingModelDetail, error) {
	raw, err := doHarnsIoTGet(ctx, cfg, fmt.Sprintf("/api/v1/iot/thingModels/%s", url.PathEscape(thingModelID)), nil)
	if err != nil {
		return nil, err
	}
	var detail iotThingModelDetail
	if err := json.Unmarshal(raw, &detail); err != nil {
		return nil, err
	}
	return &detail, nil
}

func fetchHarnsIoTDevices(ctx context.Context, cfg datasource.HarnsIoTConfig, thingModelID, keyword string) ([]IoTDeviceItem, error) {
	all := make([]IoTDeviceItem, 0)
	for page := 1; page <= harnsIoTMaxDevicePages; page++ {
		q := url.Values{}
		q.Set("page", strconv.Itoa(page))
		q.Set("pageSize", strconv.Itoa(harnsIoTPageSize))
		if strings.TrimSpace(thingModelID) != "" {
			q.Set("thingModelId", strings.TrimSpace(thingModelID))
		}
		if strings.TrimSpace(keyword) != "" {
			q.Set("keyword", strings.TrimSpace(keyword))
		}
		raw, err := doHarnsIoTGet(ctx, cfg, "/api/v1/iot/things", q)
		if err != nil {
			return nil, fmt.Errorf("拉取物模型设备列表失败: %w", err)
		}
		items, total, err := decodeGatewayPage[IoTDeviceItem](raw)
		if err != nil {
			return nil, fmt.Errorf("解析物模型设备列表失败: %w", err)
		}
		all = append(all, items...)
		if len(items) == 0 || (total > 0 && len(all) >= total) || len(items) < harnsIoTPageSize {
			break
		}
	}
	return all, nil
}

func decodeRawJSONValue(raw json.RawMessage) any {
	trimmed := bytes.TrimSpace(raw)
	if len(trimmed) == 0 || bytes.Equal(trimmed, []byte("null")) {
		return nil
	}
	var val any
	if err := json.Unmarshal(trimmed, &val); err != nil {
		return string(trimmed)
	}
	return val
}

func fetchHarnsIoTDeviceShadowValues(ctx context.Context, cfg datasource.HarnsIoTConfig, thingID string) (map[string]any, int64, error) {
	props := make(map[string]any)
	var shadowTs int64

	// Optional static features (ignore errors if endpoint empty/unavailable).
	if featRaw, err := doHarnsIoTGet(ctx, cfg, fmt.Sprintf("/api/v1/iot/things/%s/features", url.PathEscape(thingID)), nil); err == nil && len(featRaw) > 0 {
		var featMap map[string]json.RawMessage
		if json.Unmarshal(featRaw, &featMap) == nil {
			for k, v := range featMap {
				key := strings.TrimSpace(k)
				if key != "" {
					props[key] = decodeRawJSONValue(v)
				}
			}
		}
	}

	for page := 1; page <= harnsIoTMaxDevicePages; page++ {
		q := url.Values{}
		q.Set("page", strconv.Itoa(page))
		q.Set("pageSize", strconv.Itoa(harnsIoTPageSize))
		raw, err := doHarnsIoTGet(ctx, cfg, fmt.Sprintf("/api/v1/iot/things/%s/shadow", url.PathEscape(thingID)), q)
		if err != nil {
			return nil, 0, fmt.Errorf("查询设备影子失败: %w", err)
		}
		var shadow iotShadowResponse
		if err := json.Unmarshal(raw, &shadow); err != nil {
			return nil, 0, fmt.Errorf("解析设备影子失败: %w", err)
		}
		if shadow.Timestamp > 0 {
			shadowTs = shadow.Timestamp
		}
		items, total, err := decodeGatewayPage[iotShadowProperty](shadow.Properties)
		if err != nil {
			return nil, 0, fmt.Errorf("解析设备影子属性列表失败: %w", err)
		}
		for _, item := range items {
			key := strings.TrimSpace(item.Identifier)
			if key == "" {
				continue
			}
			props[key] = decodeRawJSONValue(item.Value)
		}
		if len(items) == 0 || (total > 0 && page*harnsIoTPageSize >= total) || len(items) < harnsIoTPageSize {
			break
		}
	}
	return props, shadowTs, nil
}

func enrichDeviceSnapshot(dev IoTDeviceItem, props map[string]any, ts int64) map[string]any {
	out := make(map[string]any, len(props)+5)
	for k, v := range props {
		out[k] = v
	}
	out["thingId"] = dev.ID
	out["deviceKey"] = dev.DeviceKey
	out["deviceName"] = dev.DeviceName
	out["onlineStatus"] = dev.OnlineStatus
	if ts > 0 {
		out["timestamp"] = ts
	}
	return out
}

func fetchHarnsIoTAllDeviceSnapshots(ctx context.Context, cfg datasource.HarnsIoTConfig, devices []IoTDeviceItem) []map[string]any {
	if len(devices) == 0 {
		return []map[string]any{}
	}
	const maxDevices = 100
	if len(devices) > maxDevices {
		devices = devices[:maxDevices]
	}
	results := make([]map[string]any, len(devices))
	sem := make(chan struct{}, 5)
	var wg sync.WaitGroup

	for i, dev := range devices {
		sem <- struct{}{}
		wg.Add(1)
		go func(idx int, item IoTDeviceItem) {
			defer wg.Done()
			defer func() { <-sem }()
			props, ts, err := fetchHarnsIoTDeviceShadowValues(ctx, cfg, item.ID)
			if err != nil {
				props = map[string]any{}
			}
			results[idx] = enrichDeviceSnapshot(item, props, ts)
		}(i, dev)
	}
	wg.Wait()
	return results
}

func selectTargetIoTDevice(devices []IoTDeviceItem, requestedKey, requestedID string) *IoTDeviceItem {
	if len(devices) == 0 {
		return nil
	}
	if requestedID != "" {
		for i := range devices {
			if devices[i].ID == requestedID {
				return &devices[i]
			}
		}
	}
	if requestedKey != "" {
		for i := range devices {
			if devices[i].DeviceKey == requestedKey {
				return &devices[i]
			}
		}
	}
	// Default: pick first online & enabled device, then first enabled device, then first device.
	for i := range devices {
		if devices[i].Enable == 1 && devices[i].OnlineStatus == 1 {
			return &devices[i]
		}
	}
	for i := range devices {
		if devices[i].Enable == 1 {
			return &devices[i]
		}
	}
	return &devices[0]
}

func parseDeviceKeyCSV(raw string) []string {
	if strings.TrimSpace(raw) == "" {
		return nil
	}
	seen := make(map[string]struct{})
	out := make([]string, 0)
	for _, part := range strings.Split(raw, ",") {
		k := strings.TrimSpace(part)
		if k == "" || strings.HasPrefix(k, "{{") {
			continue
		}
		if _, dup := seen[k]; dup {
			continue
		}
		seen[k] = struct{}{}
		out = append(out, k)
	}
	sort.Strings(out)
	return out
}
