package aiassistant

import (
	"context"
	"encoding/base64"
	"fmt"
	"io"
	"mime"
	"net/http"
	"path/filepath"
	"regexp"
	"strings"

	"harns-platform/pkg/twin/apis/response"
)

type ImageRef struct {
	FileID   string `json:"fileId,omitempty"`
	Name     string `json:"name,omitempty"`
	MimeType string `json:"mimeType,omitempty"`
	Path     string `json:"path,omitempty"`
	URL      string `json:"url,omitempty"`
	Data     string `json:"data,omitempty"`
}

type AIAsset struct {
	Kind      string `json:"kind"`
	Name      string `json:"name"`
	FileID    string `json:"fileId"`
	Path      string `json:"path"`
	URL       string `json:"url"`
	MimeType  string `json:"mimeType"`
	SizeBytes int64  `json:"sizeBytes"`
	Content   string `json:"content,omitempty"`
}

type ImageEditPlan struct {
	SourceImageID string `json:"sourceImageId,omitempty"`
	SourceFileID  string `json:"sourceFileId,omitempty"`
	SourceURL     string `json:"sourceUrl,omitempty"`
	Prompt        string `json:"prompt"`
	MaskImageID   string `json:"maskImageId,omitempty"`
	Size          string `json:"size,omitempty"`
}

type resolvedImage struct {
	asset AIAsset
	data  []byte
}

type storedImage struct {
	asset AIAsset
	data  []byte
}

var (
	svgScriptRegex        = regexp.MustCompile(`(?is)<script[^>]*>.*?</script>`)
	svgForeignObjectRegex = regexp.MustCompile(`(?is)<foreignObject[^>]*>.*?</foreignObject>`)
	svgEventAttrRegex     = regexp.MustCompile(`(?i)\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)`)
	svgJavascriptRegex    = regexp.MustCompile(`(?i)javascript\s*:`)
)

func supportedImageExt(ext string) bool {
	switch strings.ToLower(ext) {
	case ".png", ".jpg", ".jpeg", ".webp", ".svg":
		return true
	default:
		return false
	}
}

func imageMimeFromName(name string) string {
	ext := strings.ToLower(filepath.Ext(name))
	if byExt := mime.TypeByExtension(ext); byExt != "" {
		return byExt
	}
	switch ext {
	case ".jpg", ".jpeg":
		return "image/jpeg"
	case ".svg":
		return "image/svg+xml"
	case ".webp":
		return "image/webp"
	default:
		return "image/png"
	}
}

func imageExtFromMime(mimeType string) string {
	mimeType = strings.ToLower(strings.TrimSpace(strings.Split(mimeType, ";")[0]))
	switch mimeType {
	case "image/jpeg", "image/jpg":
		return ".jpg"
	case "image/webp":
		return ".webp"
	case "image/svg+xml":
		return ".svg"
	default:
		return ".png"
	}
}

func sanitizeSVG(raw string) (string, error) {
	svg := strings.TrimSpace(raw)
	if svg == "" {
		return "", fmt.Errorf("SVG 内容为空")
	}
	if len(svg) > 512<<10 {
		return "", fmt.Errorf("SVG 内容过大")
	}
	lower := strings.ToLower(svg)
	start := strings.Index(lower, "<svg")
	if start < 0 {
		return "", fmt.Errorf("不是合法的 SVG 内容")
	}
	svg = strings.TrimSpace(svg[start:])
	lower = strings.ToLower(svg)
	if end := strings.LastIndex(lower, "</svg>"); end >= 0 {
		svg = strings.TrimSpace(svg[:end+len("</svg>")])
	} else {
		return "", fmt.Errorf("SVG 缺少结束标签")
	}
	svg = svgScriptRegex.ReplaceAllString(svg, "")
	svg = svgForeignObjectRegex.ReplaceAllString(svg, "")
	svg = svgEventAttrRegex.ReplaceAllString(svg, "")
	svg = svgJavascriptRegex.ReplaceAllString(svg, "")
	svg = regexp.MustCompile(`(?is)<!DOCTYPE[^>]*>`).ReplaceAllString(svg, "")
	return svg, nil
}

func (s *Service) saveAsset(ctx context.Context, kind, name, ext, mimeType string, data []byte, content string) (AIAsset, error) {
	if s.objStore == nil {
		return AIAsset{}, response.ErrBadRequest("文件存储未配置")
	}
	fileID := newID()
	if ext == "" {
		ext = imageExtFromMime(mimeType)
	}
	objectKey := "images/ai/" + fileID + ext
	if err := s.objStore.Put(ctx, objectKey, data, mimeType); err != nil {
		return AIAsset{}, response.ErrInternal("保存 AI 资源失败")
	}
	asset := AIAsset{
		Kind:      kind,
		Name:      name,
		FileID:    fileID,
		Path:      objectKey,
		URL:       s.objStore.AccessURL(objectKey),
		MimeType:  mimeType,
		SizeBytes: int64(len(data)),
		Content:   content,
	}
	return asset, nil
}

func (s *Service) resolveImageRef(ctx context.Context, ref ImageRef) (*resolvedImage, error) {
	if id := strings.TrimSpace(ref.FileID); id != "" {
		s.mu.Lock()
		item := s.images[id]
		s.mu.Unlock()
		if item != nil {
			return &resolvedImage{asset: item.asset, data: item.data}, nil
		}
	}
	if strings.TrimSpace(ref.Data) != "" {
		raw := strings.TrimSpace(ref.Data)
		mimeType := strings.TrimSpace(ref.MimeType)
		if strings.HasPrefix(raw, "data:") {
			header, body, ok := strings.Cut(raw, ",")
			if ok {
				if idx := strings.Index(header, ":"); idx >= 0 {
					if semi := strings.Index(header[idx+1:], ";"); semi > 0 {
						mimeType = header[idx+1 : idx+1+semi]
					}
				}
				raw = body
			}
		}
		data, err := base64.StdEncoding.DecodeString(raw)
		if err != nil {
			return nil, response.ErrBadRequest("图片数据格式错误")
		}
		if mimeType == "" {
			mimeType = http.DetectContentType(data)
		}
		name := strings.TrimSpace(ref.Name)
		if name == "" {
			name = "image" + imageExtFromMime(mimeType)
		}
		return &resolvedImage{
			asset: AIAsset{Kind: "image", Name: name, MimeType: mimeType, SizeBytes: int64(len(data))},
			data:  data,
		}, nil
	}
	key := strings.TrimSpace(ref.Path)
	if key == "" {
		key = pathFromFileURL(strings.TrimSpace(ref.URL))
	}
	if key == "" {
		return nil, response.ErrBadRequest("图片缺少 fileId/path/url/data")
	}
	if !strings.HasPrefix(key, "images/") || strings.Contains(key, "..") {
		return nil, response.ErrBadRequest("非法图片路径")
	}
	if s.objStore == nil {
		return nil, response.ErrBadRequest("文件存储未配置")
	}
	rc, mimeType, size, err := s.objStore.Get(ctx, key)
	if err != nil {
		return nil, response.ErrBadRequest("图片不存在或已失效")
	}
	defer func() { _ = rc.Close() }()
	data, err := io.ReadAll(io.LimitReader(rc, 10<<20))
	if err != nil {
		return nil, response.ErrInternal("读取图片失败")
	}
	if mimeType == "" {
		mimeType = imageMimeFromName(key)
	}
	name := strings.TrimSpace(ref.Name)
	if name == "" {
		name = filepath.Base(key)
	}
	return &resolvedImage{
		asset: AIAsset{
			Kind:      "image",
			Name:      name,
			Path:      key,
			URL:       s.objStore.AccessURL(key),
			MimeType:  mimeType,
			SizeBytes: size,
		},
		data: data,
	}, nil
}

func pathFromFileURL(raw string) string {
	trimmed := strings.TrimSpace(raw)
	const prefix = "/api/v1/files/"
	if strings.HasPrefix(trimmed, prefix) {
		return strings.TrimPrefix(trimmed, prefix)
	}
	return ""
}
