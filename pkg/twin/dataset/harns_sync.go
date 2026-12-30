package dataset

import (
	"context"
	"crypto/sha256"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strings"
	"sync"
	"time"

	"github.com/oklog/ulid/v2"

	"harns-platform/pkg/twin/datasource"
	"harns-platform/pkg/twin/hgtoken"
	"harns-platform/pkg/twin/logging"
)

type gatewayEnvelope struct {
	Code    int             `json:"code"`
	Message string          `json:"message"`
	Data    json.RawMessage `json:"data"`
}

type gatewayCollectionItem struct {
	ID               string `json:"id"`
	Name             string `json:"name"`
	DriverType       string `json:"driverType"`
	DriverModel      string `json:"driverModel"`
	CollectorCycleMs int    `json:"collectorCycleMs"`
	Enable           bool   `json:"enable"`
}

type gatewayVariableItem struct {
	Name         string `json:"name"`
	Type         string `json:"type"`
	DataType     string `json:"dataType"`
	Address      string `json:"address"`
	AccessMode   string `json:"accessMode"`
	IsCalculated bool   `json:"isCalculated"`
	Value        any    `json:"value"`
}

func normalizeGatewayAccessMode(raw string) string {
	switch strings.ToLower(strings.TrimSpace(raw)) {
	case "r", "w", "rw":
		return strings.ToLower(strings.TrimSpace(raw))
	default:
		return ""
	}
}

func isGatewayVariableWritable(accessMode string, isCalculated bool) bool {
	if isCalculated {
		return false
	}
	mode := normalizeGatewayAccessMode(accessMode)
	return mode == "w" || mode == "rw"
}

// SyncHarnsGatewayCollections fetches all collection channels from a Harns Gateway
// datasource and upserts one dataset per channel (with its variables mapped to fieldsSchema).
func (s *Service) SyncHarnsGatewayCollections(ctx context.Context, ds *datasource.Datasource, operator string) (datasource.SyncResult, error) {
	ctx = datasource.WithDatasourceID(ctx, ds.ID)
	var cfg datasource.HarnsGatewayConfig
	if err := json.Unmarshal(ds.Config, &cfg); err != nil {
		return datasource.SyncResult{}, fmt.Errorf("解析 Harns Gateway 配置失败: %w", err)
	}
	token, err := harnsGatewayToken(ctx, cfg)
	if err != nil {
		return datasource.SyncResult{}, err
	}
	collections, err := fetchGatewayCollections(ctx, cfg, token)
	if err != nil {
		return datasource.SyncResult{}, err
	}

	res := datasource.SyncResult{}
	for _, ch := range collections {
		if strings.TrimSpace(ch.ID) == "" || !ch.Enable {
			continue
		}
		vars, vErr := fetchGatewayCollectionVariables(ctx, cfg, ch.ID, token)
		if vErr != nil {
			logging.WarnS("fetch harnsGateway collection variables failed, skip channel update",
				"datasourceId", ds.ID, "collectionId", ch.ID, "err", vErr)
			continue
		}

		fields := make([]FieldSchema, 0, len(vars))
		for _, v := range vars {
			if strings.TrimSpace(v.Name) == "" {
				continue
			}
			rawDT := strings.TrimSpace(v.DataType)
			if rawDT == "" {
				rawDT = strings.TrimSpace(v.Type)
			}
			accessMode := normalizeGatewayAccessMode(v.AccessMode)
			fields = append(fields, FieldSchema{
				FieldKey:    v.Name,
				FieldName:   v.Name,
				ValueType:   mapGatewayDataType(rawDT, v.Value),
				RawDataType: rawDT,
				AccessMode:  accessMode,
				Writable:    isGatewayVariableWritable(accessMode, v.IsCalculated),
				SampleValue: v.Value,
			})
		}

		qCfgBytes, _ := json.Marshal(HarnsGatewayConfig{
			CollectionID:   ch.ID,
			CollectionName: ch.Name,
			DriverType:     ch.DriverType,
			DriverModel:    ch.DriverModel,
		})
		dsName := strings.TrimSpace(ch.Name)
		if dsName == "" {
			dsName = ch.ID
		}
		desc := strings.TrimSpace(fmt.Sprintf("%s %s", ch.DriverType, ch.DriverModel))
		status := StatusEnabled

		existing, err := s.store.GetByCollectionRef(ctx, ds.ID, ch.ID)
		if err != nil {
			return res, err
		}
		if existing != nil {
			metadataChanged := existing.Name != dsName ||
				existing.Purpose != PurposeBoth ||
				existing.DataShape != DataShapeObject ||
				existing.Status != status ||
				string(existing.QueryConfig) != string(qCfgBytes) ||
				existing.Description != desc
			fieldsChanged := !fieldSchemasEqual(existing.FieldsSchema, fields)
			if metadataChanged {
				existing.Name = dsName
				existing.Purpose = PurposeBoth
				existing.DataShape = DataShapeObject
				existing.Status = status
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
				Type:              datasource.TypeHarnsGateway,
				Purpose:           PurposeBoth,
				DataShape:         DataShapeObject,
				RefreshIntervalMs: DefaultDatasetRefreshIntervalMs,
				Status:            status,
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
	res.Message = fmt.Sprintf("同步完成，新增 %d 个，更新 %d 个", res.Created, res.Updated)
	return res, nil
}

const hgTokenCacheTTL = 59 * time.Minute

type hgTokenCacheEntry struct {
	token     string
	expiresAt time.Time
}

var (
	hgTokenMu    sync.Mutex
	hgTokenCache = make(map[string]hgTokenCacheEntry)
)

func hgTokenCacheKey(cfg datasource.HarnsGatewayConfig) string {
	base := strings.TrimRight(strings.TrimSpace(cfg.ServerURL), "/")
	gatewayID := strings.TrimSpace(cfg.GatewayID)
	secret := strings.TrimSpace(cfg.Secret)
	if base == "" || gatewayID == "" || secret == "" {
		return ""
	}
	return fmt.Sprintf("%s|%s|%x", base, gatewayID, sha256.Sum256([]byte(secret)))
}

// harnsGatewayToken returns a cached or freshly signed X-Api-Token for the
// target gateway using its configured id and secret.
func harnsGatewayToken(_ context.Context, cfg datasource.HarnsGatewayConfig) (string, error) {
	gatewayID := strings.TrimSpace(cfg.GatewayID)
	secret := strings.TrimSpace(cfg.Secret)
	if gatewayID == "" || secret == "" {
		return "", fmt.Errorf("Harns Gateway 未配置网关 ID 或网关密钥")
	}
	key := hgTokenCacheKey(cfg)
	now := time.Now()
	if key != "" {
		hgTokenMu.Lock()
		entry, ok := hgTokenCache[key]
		hgTokenMu.Unlock()
		if ok && now.Before(entry.expiresAt) {
			return entry.token, nil
		}
	}

	token, err := hgtoken.Sign(gatewayID, secret)
	if err != nil {
		return "", fmt.Errorf("生成 Harns Gateway API Token 失败: %w", err)
	}

	ttl := hgtoken.DefaultTTL
	if ttl > hgTokenCacheTTL {
		ttl = hgTokenCacheTTL
	}
	if ttl > 0 && key != "" {
		hgTokenMu.Lock()
		hgTokenCache[key] = hgTokenCacheEntry{token: token, expiresAt: now.Add(ttl)}
		hgTokenMu.Unlock()
	}
	return token, nil
}

func invalidateHarnsGatewayToken(cfg datasource.HarnsGatewayConfig) {
	key := hgTokenCacheKey(cfg)
	if key == "" {
		return
	}
	hgTokenMu.Lock()
	delete(hgTokenCache, key)
	hgTokenMu.Unlock()
}

func fetchGatewayCollections(ctx context.Context, cfg datasource.HarnsGatewayConfig, token string) ([]gatewayCollectionItem, error) {
	// 网关分页接口在 page/pageSize 都缺省时返回全量，一次请求即可拉取所有通道。
	u := datasource.ResolveHarnsGatewayURL(cfg.ServerURL, "/api/v1/collections")
	dataRaw, err := doGatewayGet(ctx, cfg, u, token)
	if err != nil {
		return nil, fmt.Errorf("拉取 Harns Gateway 采集通道列表失败: %w", err)
	}
	items, _, err := decodeGatewayPage[gatewayCollectionItem](dataRaw)
	if err != nil {
		return nil, fmt.Errorf("解析采集通道列表失败: %w", err)
	}
	return items, nil
}

func fetchGatewayCollectionVariables(ctx context.Context, cfg datasource.HarnsGatewayConfig, collectionID, token string) ([]gatewayVariableItem, error) {
	// 同样利用全量模式，一次请求拉取该通道的全部变量。
	u := datasource.ResolveHarnsGatewayURL(cfg.ServerURL, fmt.Sprintf("/api/v1/collections/%s/variables", collectionID))
	dataRaw, err := doGatewayGet(ctx, cfg, u, token)
	if err != nil {
		return nil, err
	}
	items, _, err := decodeGatewayPage[gatewayVariableItem](dataRaw)
	return items, err
}

func doGatewayGet(ctx context.Context, cfg datasource.HarnsGatewayConfig, targetURL, token string) (json.RawMessage, error) {
	httpCfg := datasource.HTTPConfig{
		BaseURL:   cfg.ServerURL,
		TimeoutMs: cfg.TimeoutMs,
		TLS:       cfg.TLS,
		Headers:   cfg.Headers,
	}
	client, clientErr := datasource.BuildHTTPClientForContext(ctx, httpCfg)
	if clientErr != nil {
		return nil, fmt.Errorf("Harns Gateway TLS 配置无效: %w", clientErr)
	}
	for attempt := 0; attempt < 2; attempt++ {
		req, err := http.NewRequestWithContext(ctx, http.MethodGet, targetURL, nil)
		if err != nil {
			return nil, err
		}
		datasource.ApplyHTTPAuth(req, httpCfg)
		if strings.TrimSpace(token) != "" {
			req.Header.Set(hgtoken.HeaderName, token)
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
		if attempt == 0 && (resp.StatusCode == http.StatusUnauthorized || resp.StatusCode == http.StatusForbidden) {
			invalidateHarnsGatewayToken(cfg)
			freshToken, tokenErr := harnsGatewayToken(ctx, cfg)
			if tokenErr != nil {
				return nil, tokenErr
			}
			token = freshToken
			continue
		}
		if resp.StatusCode < 200 || resp.StatusCode >= 300 {
			return nil, fmt.Errorf("网关响应异常 (状态码 %d)", resp.StatusCode)
		}
		var env gatewayEnvelope
		if err := json.Unmarshal(body, &env); err == nil && len(env.Data) > 0 {
			if env.Code != 0 && env.Code != 200 {
				return nil, fmt.Errorf("网关返回业务错误 (%d): %s", env.Code, env.Message)
			}
			return env.Data, nil
		}
		return body, nil
	}
	return nil, fmt.Errorf("网关响应异常 (状态码 %d)", http.StatusUnauthorized)
}

func decodeGatewayPage[T any](raw json.RawMessage) ([]T, int, error) {
	// Support plain array response
	var direct []T
	if err := json.Unmarshal(raw, &direct); err == nil {
		return direct, len(direct), nil
	}
	// Support { items / list / records, total }
	var obj struct {
		Items   []T `json:"items"`
		List    []T `json:"list"`
		Records []T `json:"records"`
		Total   int `json:"total"`
	}
	if err := json.Unmarshal(raw, &obj); err != nil {
		return nil, 0, err
	}
	switch {
	case obj.Items != nil:
		return obj.Items, obj.Total, nil
	case obj.List != nil:
		return obj.List, obj.Total, nil
	case obj.Records != nil:
		return obj.Records, obj.Total, nil
	default:
		return []T{}, obj.Total, nil
	}
}

func mapGatewayDataType(dt string, sample any) string {
	low := strings.ToLower(strings.TrimSpace(dt))
	switch {
	case strings.Contains(low, "bool"):
		return "boolean"
	case low == "bit", strings.Contains(low, "int"), strings.Contains(low, "float"), strings.Contains(low, "double"),
		strings.Contains(low, "uint"), strings.Contains(low, "number"), strings.Contains(low, "word"),
		strings.Contains(low, "decimal"), strings.Contains(low, "real"):
		return "number"
	case strings.Contains(low, "str"), strings.Contains(low, "char"):
		return "string"
	default:
		return detectValueType(sample)
	}
}
