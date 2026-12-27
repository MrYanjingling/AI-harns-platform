package aimgr

import (
	"bytes"
	"context"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"io"
	"mime/multipart"
	"net/http"
	"net/textproto"
	"net/url"
	"strings"
	"time"
)

const tinyPNGBase64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl2n2kAAAAASUVORK5CYII="

func ResolveImageEditEndpointURL(endpointURL string) string {
	parsed, err := url.Parse(strings.TrimSpace(endpointURL))
	if err != nil {
		return endpointURL
	}
	path := strings.TrimRight(parsed.Path, "/")
	switch {
	case strings.HasSuffix(path, "/images/edits"):
		parsed.Path = path
	case strings.HasSuffix(path, "/images"):
		parsed.Path = path + "/edits"
	case path == "" || path == "/":
		parsed.Path = "/v1/images/edits"
	case strings.HasSuffix(path, "/v1"):
		parsed.Path = path + "/images/edits"
	default:
		parsed.Path = path + "/images/edits"
	}
	return parsed.String()
}

func testImageProvider(ctx context.Context, endpointURL, model, apiKey string) error {
	if strings.TrimSpace(endpointURL) == "" {
		return fmt.Errorf("endpoint URL is required")
	}
	if strings.TrimSpace(apiKey) == "" {
		return fmt.Errorf("API key is required")
	}
	pngData, err := base64.StdEncoding.DecodeString(tinyPNGBase64)
	if err != nil {
		return err
	}
	testCtx, cancel := context.WithTimeout(ctx, 30*time.Second)
	defer cancel()
	_, _, err = editImageRequest(testCtx, endpointURL, model, apiKey, pngData, "image/png", "test.png", "ping")
	return err
}

// EditImage invokes an OpenAI-compatible /images/edits endpoint and returns the generated image bytes and mime type.
func EditImage(ctx context.Context, model *RuntimeImageModel, data []byte, mimeType, fileName, prompt string) ([]byte, string, error) {
	if model == nil {
		return nil, "", fmt.Errorf("image model is not configured")
	}
	editCtx, cancel := context.WithTimeout(ctx, 120*time.Second)
	defer cancel()
	return editImageRequest(editCtx, model.EndpointURL, model.Model, model.APIKey, data, mimeType, fileName, prompt)
}

func editImageRequest(ctx context.Context, endpointURL, model, apiKey string, data []byte, mimeType, fileName, prompt string) ([]byte, string, error) {
	if strings.TrimSpace(prompt) == "" {
		prompt = "edit image"
	}
	if strings.TrimSpace(fileName) == "" {
		fileName = "image.png"
	}
	if strings.TrimSpace(mimeType) == "" {
		mimeType = "image/png"
	}
	var body bytes.Buffer
	writer := multipart.NewWriter(&body)
	_ = writer.WriteField("model", model)
	_ = writer.WriteField("prompt", prompt)
	partHeader := make(textproto.MIMEHeader)
	partHeader.Set("Content-Disposition", fmt.Sprintf(`form-data; name="image[]"; filename="%s"`, strings.NewReplacer("\\", "\\\\", `"`, `\"`).Replace(fileName)))
	partHeader.Set("Content-Type", mimeType)
	part, err := writer.CreatePart(partHeader)
	if err != nil {
		return nil, "", err
	}
	if _, err := part.Write(data); err != nil {
		return nil, "", err
	}
	if err := writer.Close(); err != nil {
		return nil, "", err
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, ResolveImageEditEndpointURL(endpointURL), &body)
	if err != nil {
		return nil, "", err
	}
	req.Header.Set("Content-Type", writer.FormDataContentType())
	req.Header.Set("Authorization", "Bearer "+strings.TrimSpace(apiKey))
	applyOpenCodeHeaders(req, "AI-harns-Twin/1.0")

	resp, err := (&http.Client{Timeout: 120 * time.Second}).Do(req)
	if err != nil {
		return nil, "", fmt.Errorf("request image model: %w", err)
	}
	defer resp.Body.Close()
	raw, err := io.ReadAll(io.LimitReader(resp.Body, 64<<20))
	if err != nil {
		return nil, "", fmt.Errorf("read image model response: %w", err)
	}
	if resp.StatusCode < http.StatusOK || resp.StatusCode >= http.StatusMultipleChoices {
		message := strings.TrimSpace(string(raw))
		if len(message) > 512 {
			message = message[:512]
		}
		return nil, "", fmt.Errorf("image model returned HTTP %d: %s", resp.StatusCode, message)
	}
	var parsed struct {
		Data []struct {
			B64JSON string `json:"b64_json"`
			URL     string `json:"url"`
		} `json:"data"`
	}
	if err := json.Unmarshal(raw, &parsed); err != nil {
		return nil, "", fmt.Errorf("decode image model response: %w", err)
	}
	if len(parsed.Data) == 0 {
		return nil, "", fmt.Errorf("image model returned no image")
	}
	item := parsed.Data[0]
	if strings.TrimSpace(item.B64JSON) != "" {
		decoded, err := base64.StdEncoding.DecodeString(item.B64JSON)
		if err != nil {
			return nil, "", fmt.Errorf("decode generated image: %w", err)
		}
		return decoded, mimeType, nil
	}
	if strings.TrimSpace(item.URL) != "" {
		dlCtx, cancel := context.WithTimeout(ctx, 60*time.Second)
		defer cancel()
		req, err := http.NewRequestWithContext(dlCtx, http.MethodGet, item.URL, nil)
		if err != nil {
			return nil, "", err
		}
		resp, err := (&http.Client{Timeout: 60 * time.Second}).Do(req)
		if err != nil {
			return nil, "", fmt.Errorf("download generated image: %w", err)
		}
		defer resp.Body.Close()
		if resp.StatusCode < http.StatusOK || resp.StatusCode >= http.StatusMultipleChoices {
			return nil, "", fmt.Errorf("download generated image returned HTTP %d", resp.StatusCode)
		}
		data, err := io.ReadAll(io.LimitReader(resp.Body, 64<<20))
		if err != nil {
			return nil, "", fmt.Errorf("read generated image: %w", err)
		}
		ct := strings.TrimSpace(resp.Header.Get("Content-Type"))
		if ct == "" {
			ct = http.DetectContentType(data)
		}
		return data, ct, nil
	}
	return nil, "", fmt.Errorf("image model response has no b64_json or url")
}
