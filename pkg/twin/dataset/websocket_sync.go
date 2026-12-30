package dataset

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"strings"
	"time"

	"github.com/gorilla/websocket"

	"harns-platform/pkg/twin/apis/response"
	"harns-platform/pkg/twin/datasource"
)

// SyncWebSocketSchema connects to the WebSocket datasource, waits up to 10 seconds for one
// upstream message, and returns the raw payload plus fields inferred from responsePath.
func (s *Service) SyncWebSocketSchema(ctx context.Context, req WebSocketSchemaSyncRequest) (*MQTTSchemaSyncResult, error) {
	dsID := strings.TrimSpace(req.DatasourceID)
	if dsID == "" {
		return nil, response.ErrBadRequest("请选择 WebSocket 数据源")
	}
	ds, err := s.dsSvc.GetByID(ctx, dsID)
	if err != nil {
		return nil, err
	}
	if ds.Type != datasource.TypeWebSocket {
		return nil, response.ErrBadRequest("仅 WebSocket 数据源支持同步 Schema")
	}
	var dsCfg datasource.WebSocketConfig
	if err := json.Unmarshal(ds.Config, &dsCfg); err != nil {
		return nil, response.ErrBadRequest("解析 WebSocket 数据源配置失败")
	}
	rawURL := strings.TrimSpace(dsCfg.URL)
	if rawURL == "" {
		return nil, response.ErrBadRequest("WebSocket 地址不能为空")
	}

	headers := http.Header{}
	for k, v := range dsCfg.Headers {
		if strings.TrimSpace(k) != "" {
			headers.Set(k, v)
		}
	}
	if token := strings.TrimSpace(dsCfg.Token); token != "" && headers.Get("Authorization") == "" {
		headers.Set("Authorization", "Bearer "+token)
	}

	dialCtx, cancelDial := context.WithTimeout(ctx, 10*time.Second)
	defer cancelDial()
	dialer := websocket.Dialer{HandshakeTimeout: 10 * time.Second}
	if strings.HasPrefix(strings.ToLower(rawURL), "wss://") {
		tlsCfg, tlsErr := datasource.BuildTLSConfig(dsCfg.EffectiveTLSClientConfig())
		if tlsErr != nil {
			return nil, response.ErrBadRequest(fmt.Sprintf("WebSocket TLS 配置无效: %v", tlsErr))
		}
		dialer.TLSClientConfig = tlsCfg
	}
	conn, resp, dialErr := dialer.DialContext(dialCtx, rawURL, headers)
	if resp != nil && resp.Body != nil {
		_ = resp.Body.Close()
	}
	if dialErr != nil {
		return nil, response.ErrBadRequest(fmt.Sprintf("连接 WebSocket 失败: %v", dialErr))
	}
	defer func() { _ = conn.Close() }()

	if msg := strings.TrimSpace(req.SubscribeMessage); msg != "" {
		if err := conn.WriteMessage(websocket.TextMessage, []byte(msg)); err != nil {
			return nil, response.ErrBadRequest(fmt.Sprintf("发送 WebSocket 订阅消息失败: %v", err))
		}
	}
	_ = conn.SetReadDeadline(time.Now().Add(10 * time.Second))
	_, raw, readErr := conn.ReadMessage()
	if readErr != nil {
		return nil, response.ErrBadRequest("10 秒内未收到 WebSocket 消息，请确认地址和订阅消息后重试")
	}

	data, parseErr := decodeStreamPayload(raw, strings.TrimSpace(req.ResponsePath), strings.TrimSpace(req.TransformScript), map[string]any{
		"value": string(raw),
	})
	if parseErr != nil {
		return nil, response.ErrBadRequest(parseErr.Error())
	}
	shape, fields, _ := InferSchema(data)
	return &MQTTSchemaSyncResult{
		Payload:   string(raw),
		Data:      data,
		DataShape: shape,
		Fields:    fields,
		Message:   "WebSocket 消息获取成功",
	}, nil
}
