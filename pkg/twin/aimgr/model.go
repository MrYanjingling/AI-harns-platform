package aimgr

import "time"

const (
	ProtocolOpenAICompatible  = "openai-compatible"
	ProtocolAnthropicMessages = "anthropic-messages"
	settingsID                = "00000000000000000000000000000001"
)

// Settings holds the single AI model configuration, merged image model configuration, MCP token and switches.
type Settings struct {
	AssistantEnabled bool
	VisionEnabled    bool
	MCPEnabled       bool
	Name             string
	Remark           string
	Model            string
	EndpointURL      string
	APIKey           string
	MCPToken         string
	ImageModel       string
	ImageEndpointURL string
	ImageAPIKey      string
	UpdatedTime      time.Time
}

// RuntimeModel is the decrypted model configuration used by the assistant.
type RuntimeModel struct {
	Name          string
	Remark        string
	Protocol      string
	EndpointURL   string
	Model         string
	APIKey        string
	VisionEnabled bool
}

// RuntimeImageModel is the decrypted image model configuration.
type RuntimeImageModel struct {
	EndpointURL string
	Model       string
	APIKey      string
}

// SettingsVo is the AI settings API response.
type SettingsVo struct {
	AssistantEnabled bool      `json:"assistantEnabled"`
	VisionEnabled    bool      `json:"visionEnabled"`
	MCPEnabled       bool      `json:"mcpEnabled"`
	Name             string    `json:"name"`
	Remark           string    `json:"remark"`
	Model            string    `json:"model"`
	EndpointURL      string    `json:"endpointUrl"`
	APIKey           string    `json:"apiKey"`
	HasAPIKey        bool      `json:"hasApiKey"`
	MCPToken         string    `json:"mcpToken"`
	ImageModel       string    `json:"imageModel"`
	ImageEndpointURL string    `json:"imageEndpointUrl"`
	ImageAPIKey      string    `json:"imageApiKey"`
	HasImageAPIKey   bool      `json:"hasImageApiKey"`
	UpdatedTime      time.Time `json:"updatedTime"`
}

type UpdateSettingsReq struct {
	AssistantEnabled bool `json:"assistantEnabled"`
	VisionEnabled    bool `json:"visionEnabled"`
	MCPEnabled       bool `json:"mcpEnabled"`
}

type UpdateModelReq struct {
	Name             string `json:"name"`
	Remark           string `json:"remark"`
	Model            string `json:"model"`
	APIKey           string `json:"apiKey"`
	EndpointURL      string `json:"endpointUrl"`
	ImageModel       string `json:"imageModel"`
	ImageEndpointURL string `json:"imageEndpointUrl"`
	ImageAPIKey      string `json:"imageApiKey"`
}
