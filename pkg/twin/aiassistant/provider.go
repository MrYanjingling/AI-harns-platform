package aiassistant

import (
	"bytes"
	"context"
	"crypto/rand"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strings"
	"time"

	"harns-platform/pkg/twin/aimgr"
)

type providerImage struct {
	MimeType string
	Data     []byte
}

type providerMessage struct {
	Role    string
	Content string
	Images  []providerImage
}

type providerResult struct {
	Content string
}

func callProvider(ctx context.Context, model *aimgr.RuntimeModel, system string, messages []providerMessage) (*providerResult, error) {
	if model.Protocol == aimgr.ProtocolAnthropicMessages {
		return callAnthropic(ctx, model, system, messages)
	}
	return callOpenAI(ctx, model, system, messages)
}

func callOpenAI(ctx context.Context, model *aimgr.RuntimeModel, system string, messages []providerMessage) (*providerResult, error) {
	converted := make([]map[string]any, 0, len(messages)+1)
	if strings.TrimSpace(system) != "" {
		converted = append(converted, map[string]any{"role": "system", "content": system})
	}
	for _, item := range messages {
		if len(item.Images) == 0 {
			converted = append(converted, map[string]any{"role": item.Role, "content": item.Content})
			continue
		}
		parts := make([]map[string]any, 0, len(item.Images)+1)
		if strings.TrimSpace(item.Content) != "" {
			parts = append(parts, map[string]any{"type": "text", "text": item.Content})
		}
		for _, img := range item.Images {
			url := "data:" + img.MimeType + ";base64," + base64.StdEncoding.EncodeToString(img.Data)
			parts = append(parts, map[string]any{
				"type":      "image_url",
				"image_url": map[string]any{"url": url},
			})
		}
		converted = append(converted, map[string]any{"role": item.Role, "content": parts})
	}
	payload := map[string]any{
		"model":       model.Model,
		"messages":    converted,
		"temperature": 0.2,
	}
	var response struct {
		Choices []struct {
			Message struct {
				Content string `json:"content"`
			} `json:"message"`
		} `json:"choices"`
	}
	if err := postJSON(ctx, model.EndpointURL, map[string]string{
		"Authorization": "Bearer " + model.APIKey,
	}, payload, &response); err != nil {
		return nil, err
	}
	if len(response.Choices) == 0 {
		return nil, fmt.Errorf("model returned no choices")
	}
	return &providerResult{Content: strings.TrimSpace(response.Choices[0].Message.Content)}, nil
}

func callAnthropic(ctx context.Context, model *aimgr.RuntimeModel, system string, messages []providerMessage) (*providerResult, error) {
	converted := make([]map[string]any, 0, len(messages))
	for _, item := range messages {
		role := "user"
		if item.Role == "assistant" {
			role = "assistant"
		}
		if len(item.Images) == 0 {
			converted = append(converted, map[string]any{
				"role":    role,
				"content": []map[string]any{{"type": "text", "text": item.Content}},
			})
			continue
		}
		blocks := make([]map[string]any, 0, len(item.Images)+1)
		if strings.TrimSpace(item.Content) != "" {
			blocks = append(blocks, map[string]any{"type": "text", "text": item.Content})
		}
		for _, img := range item.Images {
			blocks = append(blocks, map[string]any{
				"type": "image",
				"source": map[string]any{
					"type":       "base64",
					"media_type": img.MimeType,
					"data":       base64.StdEncoding.EncodeToString(img.Data),
				},
			})
		}
		converted = append(converted, map[string]any{"role": role, "content": blocks})
	}
	payload := map[string]any{
		"model":      model.Model,
		"max_tokens": 8192,
		"messages":   converted,
	}
	if strings.TrimSpace(system) != "" {
		payload["system"] = system
	}
	var response struct {
		Content []struct {
			Type string `json:"type"`
			Text string `json:"text"`
		} `json:"content"`
	}
	if err := postJSON(ctx, model.EndpointURL, map[string]string{
		"x-api-key":         model.APIKey,
		"anthropic-version": "2023-06-01",
	}, payload, &response); err != nil {
		return nil, err
	}
	var builder strings.Builder
	for _, block := range response.Content {
		if block.Type == "text" {
			builder.WriteString(block.Text)
		}
	}
	return &providerResult{Content: strings.TrimSpace(builder.String())}, nil
}

func postJSON(ctx context.Context, endpoint string, headers map[string]string, payload, result any) error {
	body, err := json.Marshal(payload)
	if err != nil {
		return fmt.Errorf("encode model request: %w", err)
	}
	requestCtx, cancel := context.WithTimeout(ctx, 120*time.Second)
	defer cancel()
	req, err := http.NewRequestWithContext(requestCtx, http.MethodPost, endpoint, bytes.NewReader(body))
	if err != nil {
		return fmt.Errorf("create model request: %w", err)
	}
	req.Header.Set("Content-Type", "application/json")
	for key, value := range headers {
		req.Header.Set(key, value)
	}
	applyOpenCodeHeaders(req, "AI-harns-Twin/1.0")
	resp, err := (&http.Client{Timeout: 120 * time.Second}).Do(req)
	if err != nil {
		return fmt.Errorf("request model: %w", err)
	}
	defer resp.Body.Close()
	if resp.StatusCode < http.StatusOK || resp.StatusCode >= http.StatusMultipleChoices {
		raw, _ := io.ReadAll(io.LimitReader(resp.Body, 2048))
		return fmt.Errorf("model returned HTTP %d: %s", resp.StatusCode, strings.TrimSpace(string(raw)))
	}
	if err := json.NewDecoder(io.LimitReader(resp.Body, 4<<20)).Decode(result); err != nil {
		return fmt.Errorf("decode model response: %w", err)
	}
	return nil
}

var opencodeSessionID = newOpenCodeSessionID()

func newOpenCodeSessionID() string {
	var buf [16]byte
	if _, err := rand.Read(buf[:]); err != nil {
		return fmt.Sprintf("sess_%d", time.Now().UnixNano())
	}
	return "sess_" + hex.EncodeToString(buf[:])
}

func applyOpenCodeHeaders(req *http.Request, userAgent string) {
	if req == nil || req.URL == nil || !strings.EqualFold(req.URL.Host, "opencode.ai") {
		return
	}
	req.Header.Set("x-opencode-session", opencodeSessionID)
	if req.Header.Get("User-Agent") == "" {
		req.Header.Set("User-Agent", userAgent)
	}
}
