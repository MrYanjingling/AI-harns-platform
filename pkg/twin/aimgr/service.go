package aimgr

import (
	"context"
	"crypto/rand"
	"encoding/base64"
	"fmt"
	"net/url"
	"strings"

	"harns-platform/pkg/twin/apis/response"
	"harns-platform/pkg/twin/logging"
)

// Service manages the single AI model configuration and MCP token.
type Service struct {
	store *Store
}

func NewService(store *Store) *Service {
	return &Service{store: store}
}

func (s *Service) GetSettings(ctx context.Context) (*SettingsVo, error) {
	defer logging.Trace("aimgr.GetSettings")()
	item, err := s.store.GetSettings(ctx)
	if err != nil {
		return nil, response.ErrInternal("查询 AI 配置失败")
	}
	return toSettingsVo(item), nil
}

func (s *Service) RuntimeModel(ctx context.Context) (*RuntimeModel, error) {
	item, err := s.store.GetSettings(ctx)
	if err != nil {
		return nil, response.ErrInternal("查询 AI 配置失败")
	}
	if !item.AssistantEnabled {
		return nil, response.ErrBadRequest("AI 助手未开启，请先在 AI 配置中开启")
	}
	if item.APIKey == "" || item.EndpointURL == "" || item.Model == "" {
		return nil, response.ErrBadRequest("大模型配置不完整，请先完成配置")
	}
	protocol := ProtocolForEndpoint(item.EndpointURL)
	return &RuntimeModel{
		Name:          item.Name,
		Remark:        item.Remark,
		Protocol:      protocol,
		EndpointURL:   ResolveEndpointURL(item.EndpointURL, protocol),
		Model:         item.Model,
		APIKey:        item.APIKey,
		VisionEnabled: item.VisionEnabled,
	}, nil
}

func (s *Service) RuntimeImageModel(ctx context.Context) (*RuntimeImageModel, error) {
	item, err := s.store.GetSettings(ctx)
	if err != nil {
		return nil, response.ErrInternal("查询 AI 配置失败")
	}
	if !item.VisionEnabled {
		return nil, response.ErrBadRequest("多模态未开启，请先在 AI 配置中开启多模态")
	}
	if item.ImageAPIKey == "" || item.ImageEndpointURL == "" || item.ImageModel == "" {
		return nil, response.ErrBadRequest("图片模型配置不完整，请先完成配置")
	}
	return &RuntimeImageModel{
		EndpointURL: ResolveImageEditEndpointURL(item.ImageEndpointURL),
		Model:       item.ImageModel,
		APIKey:      item.ImageAPIKey,
	}, nil
}

func (s *Service) UpdateSettings(ctx context.Context, req *UpdateSettingsReq) (*SettingsVo, error) {
	defer logging.Trace("aimgr.UpdateSettings", "assistant", req.AssistantEnabled, "vision", req.VisionEnabled, "mcp", req.MCPEnabled)()
	item, err := s.store.GetSettings(ctx)
	if err != nil {
		return nil, response.ErrInternal("查询 AI 配置失败")
	}
	item.AssistantEnabled = req.AssistantEnabled
	item.VisionEnabled = req.VisionEnabled
	item.MCPEnabled = req.MCPEnabled
	switch {
	case item.MCPEnabled && item.MCPToken == "":
		value, err := newToken()
		if err != nil {
			return nil, response.ErrInternal("生成 MCP Token 失败")
		}
		item.MCPToken = value
	case !item.MCPEnabled:
		item.MCPToken = ""
	}
	if err := s.store.UpdateSettings(ctx, item); err != nil {
		return nil, response.ErrInternal("保存 AI 配置失败")
	}
	return toSettingsVo(item), nil
}

func (s *Service) UpdateModel(ctx context.Context, req *UpdateModelReq) (*SettingsVo, error) {
	defer logging.Trace("aimgr.UpdateModel", "name", req.Name, "endpointUrl", req.EndpointURL)()
	item, err := s.store.GetSettings(ctx)
	if err != nil {
		return nil, response.ErrInternal("查询 AI 配置失败")
	}
	apiKey := strings.TrimSpace(req.APIKey)
	if apiKey == "" {
		apiKey = item.APIKey
	}
	imageAPIKey := strings.TrimSpace(req.ImageAPIKey)
	if imageAPIKey == "" {
		imageAPIKey = item.ImageAPIKey
	}
	imageModel := strings.TrimSpace(req.ImageModel)
	imageEndpointURL := strings.TrimSpace(req.ImageEndpointURL)
	if err := validateModel(req.Name, req.Model, req.EndpointURL, apiKey); err != nil {
		return nil, err
	}
	if item.VisionEnabled {
		if err := validateModelFields(imageModel, imageEndpointURL, imageAPIKey); err != nil {
			return nil, err
		}
	}
	item.Name = strings.TrimSpace(req.Name)
	item.Remark = strings.TrimSpace(req.Remark)
	item.Model = strings.TrimSpace(req.Model)
	item.EndpointURL = strings.TrimSpace(req.EndpointURL)
	item.APIKey = apiKey
	item.ImageModel = imageModel
	item.ImageEndpointURL = imageEndpointURL
	item.ImageAPIKey = imageAPIKey
	if err := s.store.UpdateSettings(ctx, item); err != nil {
		return nil, response.ErrInternal("保存大模型配置失败")
	}
	return toSettingsVo(item), nil
}

func (s *Service) TestModel(ctx context.Context, req *UpdateModelReq) error {
	defer logging.Trace("aimgr.TestModel")()
	item, err := s.store.GetSettings(ctx)
	if err != nil {
		return response.ErrInternal("查询 AI 配置失败")
	}
	name := strings.TrimSpace(req.Name)
	if name == "" {
		name = item.Name
	}
	endpointURL := strings.TrimSpace(req.EndpointURL)
	if endpointURL == "" {
		endpointURL = item.EndpointURL
	}
	apiKey := strings.TrimSpace(req.APIKey)
	if apiKey == "" {
		apiKey = item.APIKey
	}
	model := strings.TrimSpace(req.Model)
	if model == "" {
		model = item.Model
	}
	if err := validateModel(name, model, endpointURL, apiKey); err != nil {
		return err
	}
	if err := testProvider(ctx, ProtocolForEndpoint(endpointURL), endpointURL, model, apiKey); err != nil {
		return response.ErrBadRequest(err.Error())
	}
	return nil
}

func (s *Service) UpdateImageModel(ctx context.Context, req *UpdateModelReq) (*SettingsVo, error) {
	defer logging.Trace("aimgr.UpdateImageModel", "endpointUrl", req.EndpointURL)()
	item, err := s.store.GetSettings(ctx)
	if err != nil {
		return nil, response.ErrInternal("查询 AI 配置失败")
	}
	apiKey := strings.TrimSpace(req.APIKey)
	if apiKey == "" {
		apiKey = item.ImageAPIKey
	}
	if err := validateModelFields(req.Model, req.EndpointURL, apiKey); err != nil {
		return nil, err
	}
	item.ImageModel = strings.TrimSpace(req.Model)
	item.ImageEndpointURL = strings.TrimSpace(req.EndpointURL)
	item.ImageAPIKey = apiKey
	if err := s.store.UpdateSettings(ctx, item); err != nil {
		return nil, response.ErrInternal("保存图片模型配置失败")
	}
	return toSettingsVo(item), nil
}

func (s *Service) TestImageModel(ctx context.Context, req *UpdateModelReq) error {
	defer logging.Trace("aimgr.TestImageModel")()
	item, err := s.store.GetSettings(ctx)
	if err != nil {
		return response.ErrInternal("查询 AI 配置失败")
	}
	endpointURL := strings.TrimSpace(req.EndpointURL)
	if endpointURL == "" {
		endpointURL = item.ImageEndpointURL
	}
	apiKey := strings.TrimSpace(req.APIKey)
	if apiKey == "" {
		apiKey = item.ImageAPIKey
	}
	model := strings.TrimSpace(req.Model)
	if model == "" {
		model = item.ImageModel
	}
	if err := validateModelFields(model, endpointURL, apiKey); err != nil {
		return err
	}
	if err := testImageProvider(ctx, endpointURL, model, apiKey); err != nil {
		return response.ErrBadRequest(err.Error())
	}
	return nil
}

func validateModel(name, model, endpointURL, apiKey string) error {
	name = strings.TrimSpace(name)
	if name == "" {
		return response.ErrBadRequest("名称不能为空")
	}
	return validateModelFields(model, endpointURL, apiKey)
}

func validateModelFields(model, endpointURL, apiKey string) error {
	model = strings.TrimSpace(model)
	endpointURL = strings.TrimSpace(endpointURL)
	apiKey = strings.TrimSpace(apiKey)
	parsed, err := url.Parse(endpointURL)
	if err != nil || parsed.Host == "" || (parsed.Scheme != "http" && parsed.Scheme != "https") {
		return response.ErrBadRequest("接口地址必须是合法的 http/https URL")
	}
	if model == "" {
		return response.ErrBadRequest("模型不能为空")
	}
	if apiKey == "" {
		return response.ErrBadRequest("API Key 不能为空")
	}
	return nil
}

func ProtocolForEndpoint(endpointURL string) string {
	lower := strings.ToLower(endpointURL)
	if strings.Contains(lower, "anthropic") || strings.Contains(lower, "/messages") {
		return ProtocolAnthropicMessages
	}
	return ProtocolOpenAICompatible
}

func maskedAPIKey(value string) string {
	if strings.TrimSpace(value) == "" {
		return ""
	}
	return "********"
}

func newToken() (string, error) {
	buffer := make([]byte, 32)
	if _, err := rand.Read(buffer); err != nil {
		return "", fmt.Errorf("generate mcp token: %w", err)
	}
	return "mcp_" + base64.RawURLEncoding.EncodeToString(buffer), nil
}

func toSettingsVo(item *Settings) *SettingsVo {
	if item == nil {
		return nil
	}
	return &SettingsVo{
		AssistantEnabled: item.AssistantEnabled,
		VisionEnabled:    item.VisionEnabled,
		MCPEnabled:       item.MCPEnabled,
		Name:             item.Name,
		Remark:           item.Remark,
		Model:            item.Model,
		EndpointURL:      item.EndpointURL,
		APIKey:           maskedAPIKey(item.APIKey),
		HasAPIKey:        item.APIKey != "",
		MCPToken:         item.MCPToken,
		ImageModel:       item.ImageModel,
		ImageEndpointURL: item.ImageEndpointURL,
		ImageAPIKey:      maskedAPIKey(item.ImageAPIKey),
		HasImageAPIKey:   item.ImageAPIKey != "",
		UpdatedTime:      item.UpdatedTime,
	}
}
