package aiassistant

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"mime/multipart"
	"net/http"
	"path/filepath"
	"regexp"
	"strings"
	"sync"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/oklog/ulid/v2"

	"harns-platform/pkg/twin/aimgr"
	"harns-platform/pkg/twin/apis/response"
	"harns-platform/pkg/twin/file"
	"harns-platform/pkg/twin/logging"
)

const (
	maxMessages         = 20
	maxDocumentFiles    = 5
	maxDocumentFileSize = 10 << 20
	maxDocumentTotal    = 50 << 20
	maxDocumentContext  = 48 << 10
	maxRequestContext   = 8 << 10
	maxImageFiles       = 5
	maxImageFileSize    = 10 << 20
	maxImageTotal       = 30 << 20
)

type Message struct {
	Role    string `json:"role"`
	Content string `json:"content"`
}

type Attachment struct {
	Name    string `json:"name"`
	Content string `json:"content"`
}

type ToolApproval struct {
	ID       string `json:"id"`
	Approved bool   `json:"approved"`
}

type ChatRequest struct {
	Messages    []Message       `json:"messages"`
	Images      []ImageRef      `json:"images,omitempty"`
	Attachments []Attachment    `json:"attachments,omitempty"`
	DocumentIDs []string        `json:"documentIds,omitempty"`
	PendingID   string          `json:"pendingId,omitempty"`
	Approvals   []ToolApproval  `json:"approvals,omitempty"`
	Context     json.RawMessage `json:"context,omitempty"`
}

type ChatResponse struct {
	Reply         string            `json:"reply"`
	Actions       []json.RawMessage `json:"actions,omitempty"`
	Assets        []AIAsset         `json:"assets,omitempty"`
	SVG           string            `json:"svg,omitempty"`
	Tools         []string          `json:"tools,omitempty"`
	Clarification *Clarification    `json:"clarification,omitempty"`
	PendingID     string            `json:"pendingId,omitempty"`
	Pending       []PendingTool     `json:"pending,omitempty"`
}

type Clarification struct {
	Question    string   `json:"question"`
	Options     []string `json:"options"`
	AllowCustom bool     `json:"allowCustom"`
}

type PendingTool struct {
	ID          string          `json:"id"`
	Name        string          `json:"name"`
	Description string          `json:"description,omitempty"`
	Risk        string          `json:"risk"`
	Arguments   json.RawMessage `json:"arguments"`
}

type Document struct {
	ID          string    `json:"id"`
	Name        string    `json:"name"`
	Ext         string    `json:"ext"`
	Size        int64     `json:"size"`
	TextSize    int       `json:"textSize"`
	ChunkCount  int       `json:"chunkCount"`
	CreatedTime time.Time `json:"createdTime"`
}

type storedDocument struct {
	meta    Document
	ownerID string
	content string
}

type Service struct {
	settings  *aimgr.Service
	objStore  file.ObjectStore
	mu        sync.Mutex
	documents map[string]*storedDocument
	images    map[string]*storedImage
}

func NewService(settings *aimgr.Service, objStore ...file.ObjectStore) *Service {
	var store file.ObjectStore
	if len(objStore) > 0 {
		store = objStore[0]
	}
	return &Service{
		settings:  settings,
		objStore:  store,
		documents: make(map[string]*storedDocument),
		images:    make(map[string]*storedImage),
	}
}

func newID() string {
	return ulid.Make().String()
}

func (s *Service) InstallHandler(group *gin.RouterGroup) {
	group.POST("/chat", s.chatHandler)
	group.POST("/images", s.uploadImagesHandler)
	group.POST("/documents", s.uploadDocumentsHandler)
	group.GET("/documents", s.listDocumentsHandler)
	group.DELETE("/documents/:id", s.deleteDocumentHandler)
}

func (s *Service) chatHandler(c *gin.Context) {
	var req ChatRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.WriteError(c, response.ErrBadRequest("请求参数格式错误"))
		return
	}
	result, err := s.Chat(c.Request.Context(), c.GetHeader("Accept-Language"), &req)
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, result)
}

type assistantPayload struct {
	Reply     string            `json:"reply"`
	Actions   []json.RawMessage `json:"actions"`
	SVG       string            `json:"svg"`
	ImageEdit *ImageEditPlan    `json:"imageEdit"`
}

func (s *Service) Chat(ctx context.Context, lang string, req *ChatRequest) (*ChatResponse, error) {
	defer logging.Trace("aiassistant.Chat", "messages", len(req.Messages), "images", len(req.Images))()
	if s == nil || s.settings == nil {
		return nil, response.ErrBadRequest("AI 助手未初始化")
	}
	model, err := s.settings.RuntimeModel(ctx)
	if err != nil {
		return nil, err
	}
	if len(req.Images) > 0 && !model.VisionEnabled {
		return nil, response.ErrBadRequest("当前大模型未开启多模态图片输入，请先在 AI 配置中开启")
	}

	resolvedImages := make([]*resolvedImage, 0, len(req.Images))
	for _, ref := range req.Images {
		img, loadErr := s.resolveImageRef(ctx, ref)
		if loadErr != nil {
			return nil, loadErr
		}
		resolvedImages = append(resolvedImages, img)
	}

	messages := make([]providerMessage, 0, len(req.Messages)+1)
	for _, item := range req.Messages {
		content := strings.TrimSpace(item.Content)
		if content == "" {
			continue
		}
		role := "user"
		if item.Role == "assistant" {
			role = "assistant"
		}
		messages = append(messages, providerMessage{Role: role, Content: content})
	}
	if len(messages) == 0 {
		return nil, response.ErrBadRequest("消息内容不能为空")
	}
	if len(messages) > maxMessages {
		messages = messages[len(messages)-maxMessages:]
	}
	if len(req.DocumentIDs) > 0 {
		if contextText := s.documentContext(req.DocumentIDs); contextText != "" {
			last := len(messages) - 1
			messages[last].Content += "\n\n--- 文档上下文 ---\n" + contextText
		}
	}
	if len(resolvedImages) > 0 {
		targetIdx := len(messages) - 1
		for i := len(messages) - 1; i >= 0; i-- {
			if messages[i].Role == "user" {
				targetIdx = i
				break
			}
		}
		for _, img := range resolvedImages {
			messages[targetIdx].Images = append(messages[targetIdx].Images, providerImage{
				MimeType: img.asset.MimeType,
				Data:     img.data,
			})
		}
	}

	system := buildSystemPrompt(lang, req.Context, messages, resolvedImages)
	result, err := callProvider(ctx, model, system, messages)
	if err != nil {
		logging.WarnS("AI assistant model request failed", "err", err)
		return nil, response.ErrBadRequest(fmt.Sprintf("AI 模型请求失败: %v", err))
	}
	if strings.TrimSpace(result.Content) == "" {
		return nil, response.ErrBadRequest("AI 模型返回了空响应")
	}

	payload, structured := extractAssistantPayload(result.Content)
	responseData := &ChatResponse{Reply: strings.TrimSpace(payload.Reply)}
	if !structured || responseData.Reply == "" {
		responseData.Reply = strings.TrimSpace(result.Content)
	}
	if len(payload.Actions) > 0 {
		responseData.Actions = payload.Actions
	}

	svgText := strings.TrimSpace(payload.SVG)
	if svgText == "" && !isIconEditorContext(req.Context) {
		if extracted := extractInlineSVG(result.Content); extracted != "" {
			svgText = extracted
		}
	}
	if svgText != "" && (!isIconEditorContext(req.Context) || len(payload.Actions) == 0) {
		validSVG, svgErr := sanitizeSVG(svgText)
		if svgErr != nil {
			return nil, response.ErrBadRequest("SVG 输出无效: " + svgErr.Error())
		}
		asset, saveErr := s.saveAsset(ctx, "svg", "ai-icon-"+newID()+".svg", ".svg", "image/svg+xml", []byte(validSVG), validSVG)
		if saveErr != nil {
			return nil, saveErr
		}
		s.mu.Lock()
		s.images[asset.FileID] = &storedImage{asset: asset, data: []byte(validSVG)}
		s.mu.Unlock()
		responseData.SVG = validSVG
		responseData.Assets = append(responseData.Assets, asset)
	}

	if payload.ImageEdit != nil {
		asset, editErr := s.executeImageEdit(ctx, payload.ImageEdit, req.Images, resolvedImages)
		if editErr != nil {
			return nil, editErr
		}
		if asset != nil {
			responseData.Assets = append(responseData.Assets, *asset)
		}
	}
	return responseData, nil
}

func (s *Service) executeImageEdit(ctx context.Context, plan *ImageEditPlan, refs []ImageRef, resolved []*resolvedImage) (*AIAsset, error) {
	if plan == nil || strings.TrimSpace(plan.Prompt) == "" {
		return nil, response.ErrBadRequest("图片编辑请求缺少 prompt")
	}
	sourceID := strings.TrimSpace(plan.SourceImageID)
	if sourceID == "" {
		sourceID = strings.TrimSpace(plan.SourceFileID)
	}
	var source *resolvedImage
	if sourceID != "" || strings.TrimSpace(plan.SourceURL) != "" {
		ref := ImageRef{FileID: sourceID, URL: strings.TrimSpace(plan.SourceURL)}
		for _, existing := range refs {
			if sourceID != "" && existing.FileID == sourceID {
				ref = existing
				break
			}
			if strings.TrimSpace(plan.SourceURL) != "" && existing.URL == strings.TrimSpace(plan.SourceURL) {
				ref = existing
				break
			}
		}
		img, err := s.resolveImageRef(ctx, ref)
		if err != nil {
			return nil, err
		}
		source = img
	} else if len(resolved) > 0 {
		source = resolved[0]
	}
	if source == nil {
		return nil, response.ErrBadRequest("图片编辑缺少源图片")
	}
	imageModel, err := s.settings.RuntimeImageModel(ctx)
	if err != nil {
		return nil, err
	}
	generated, mimeType, err := aimgr.EditImage(ctx, imageModel, source.data, source.asset.MimeType, source.asset.Name, plan.Prompt)
	if err != nil {
		logging.WarnS("AI image edit failed", "err", err)
		return nil, response.ErrBadRequest("图片编辑失败: " + err.Error())
	}
	if mimeType == "" {
		mimeType = http.DetectContentType(generated)
	}
	ext := imageExtFromMime(mimeType)
	name := "ai-edited-" + newID() + ext
	asset, err := s.saveAsset(ctx, "image", name, ext, mimeType, generated, "")
	if err != nil {
		return nil, err
	}
	s.mu.Lock()
	s.images[asset.FileID] = &storedImage{asset: asset, data: generated}
	s.mu.Unlock()
	return &asset, nil
}

func (s *Service) uploadImagesHandler(c *gin.Context) {
	if s.objStore == nil {
		response.WriteError(c, response.ErrBadRequest("文件存储未配置"))
		return
	}
	if err := c.Request.ParseMultipartForm(32 << 20); err != nil {
		response.WriteError(c, response.ErrBadRequest("解析上传图片失败"))
		return
	}
	if c.Request.MultipartForm != nil {
		defer func() { _ = c.Request.MultipartForm.RemoveAll() }()
	}
	files := c.Request.MultipartForm.File["files"]
	if len(files) == 0 {
		files = c.Request.MultipartForm.File["file"]
	}
	if len(files) == 0 {
		response.WriteError(c, response.ErrBadRequest("请选择要上传的图片"))
		return
	}
	if len(files) > maxImageFiles {
		response.WriteError(c, response.ErrBadRequest(fmt.Sprintf("最多上传 %d 张图片", maxImageFiles)))
		return
	}
	var total int64
	assets := make([]AIAsset, 0, len(files))
	for _, header := range files {
		if header == nil {
			continue
		}
		name := filepath.Base(strings.TrimSpace(header.Filename))
		ext := strings.ToLower(filepath.Ext(name))
		if !supportedImageExt(ext) {
			response.WriteError(c, response.ErrBadRequest(fmt.Sprintf("不支持的图片格式: %s", name)))
			return
		}
		if header.Size > maxImageFileSize {
			response.WriteError(c, response.ErrBadRequest(fmt.Sprintf("图片过大: %s", name)))
			return
		}
		total += header.Size
		if total > maxImageTotal {
			response.WriteError(c, response.ErrBadRequest("图片总大小超过限制"))
			return
		}
		fileHandle, err := header.Open()
		if err != nil {
			response.WriteError(c, response.ErrBadRequest(fmt.Sprintf("读取图片失败: %s", name)))
			return
		}
		data, err := io.ReadAll(io.LimitReader(fileHandle, maxImageFileSize+1))
		_ = fileHandle.Close()
		if err != nil || int64(len(data)) > maxImageFileSize {
			response.WriteError(c, response.ErrBadRequest(fmt.Sprintf("读取图片失败: %s", name)))
			return
		}
		mimeType := imageMimeFromName(name)
		if ext == ".svg" {
			sanitized, svgErr := sanitizeSVG(string(data))
			if svgErr != nil {
				response.WriteError(c, response.ErrBadRequest(fmt.Sprintf("SVG 文件无效: %s", name)))
				return
			}
			data = []byte(sanitized)
			asset, saveErr := s.saveAsset(c.Request.Context(), "image", name, ".svg", "image/svg+xml", data, sanitized)
			if saveErr != nil {
				response.WriteError(c, saveErr)
				return
			}
			s.mu.Lock()
			s.images[asset.FileID] = &storedImage{asset: asset, data: data}
			s.mu.Unlock()
			assets = append(assets, asset)
			continue
		}
		if mimeType == "" {
			mimeType = http.DetectContentType(data)
		}
		asset, saveErr := s.saveAsset(c.Request.Context(), "image", name, ext, mimeType, data, "")
		if saveErr != nil {
			response.WriteError(c, saveErr)
			return
		}
		s.mu.Lock()
		s.images[asset.FileID] = &storedImage{asset: asset, data: data}
		s.mu.Unlock()
		assets = append(assets, asset)
	}
	response.WriteOK(c, gin.H{"images": assets})
}

func (s *Service) uploadDocumentsHandler(c *gin.Context) {
	if err := c.Request.ParseMultipartForm(16 << 20); err != nil {
		response.WriteError(c, response.ErrBadRequest("解析上传文件失败"))
		return
	}
	if c.Request.MultipartForm != nil {
		defer func() { _ = c.Request.MultipartForm.RemoveAll() }()
	}
	files := c.Request.MultipartForm.File["files"]
	if len(files) == 0 {
		files = c.Request.MultipartForm.File["file"]
	}
	docs, err := s.AddDocuments(files)
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, gin.H{"documents": docs})
}

func (s *Service) AddDocuments(files []*multipart.FileHeader) ([]Document, error) {
	if len(files) == 0 {
		return nil, response.ErrBadRequest("请选择要上传的文件")
	}
	if len(files) > maxDocumentFiles {
		return nil, response.ErrBadRequest(fmt.Sprintf("最多上传 %d 个文件", maxDocumentFiles))
	}
	var total int64
	docs := make([]Document, 0, len(files))
	for _, header := range files {
		if header == nil {
			continue
		}
		name := filepath.Base(strings.TrimSpace(header.Filename))
		ext := strings.ToLower(filepath.Ext(name))
		if !supportedTextDocument(ext) {
			return nil, response.ErrBadRequest(fmt.Sprintf("暂不支持的文件类型: %s", name))
		}
		if header.Size > maxDocumentFileSize {
			return nil, response.ErrBadRequest(fmt.Sprintf("文件过大: %s", name))
		}
		total += header.Size
		if total > maxDocumentTotal {
			return nil, response.ErrBadRequest("附件总大小超过限制")
		}
		fileHandle, err := header.Open()
		if err != nil {
			return nil, response.ErrBadRequest(fmt.Sprintf("读取文件失败: %s", name))
		}
		data, err := io.ReadAll(io.LimitReader(fileHandle, maxDocumentFileSize+1))
		_ = fileHandle.Close()
		if err != nil || int64(len(data)) > maxDocumentFileSize {
			return nil, response.ErrBadRequest(fmt.Sprintf("读取文件失败: %s", name))
		}
		text := strings.TrimSpace(string(data))
		if text == "" {
			return nil, response.ErrBadRequest(fmt.Sprintf("文件内容为空: %s", name))
		}
		doc := Document{
			ID:          newID(),
			Name:        name,
			Ext:         ext,
			Size:        int64(len(data)),
			TextSize:    len(text),
			ChunkCount:  1,
			CreatedTime: time.Now().UTC(),
		}
		s.mu.Lock()
		s.documents[doc.ID] = &storedDocument{meta: doc, content: text}
		s.mu.Unlock()
		docs = append(docs, doc)
	}
	return docs, nil
}

func supportedTextDocument(ext string) bool {
	switch ext {
	case ".txt", ".log", ".json", ".yaml", ".yml", ".csv", ".md", ".xml":
		return true
	default:
		return false
	}
}

func (s *Service) listDocumentsHandler(c *gin.Context) {
	s.mu.Lock()
	defer s.mu.Unlock()
	docs := make([]Document, 0, len(s.documents))
	for _, item := range s.documents {
		docs = append(docs, item.meta)
	}
	response.WriteOK(c, gin.H{"documents": docs})
}

func (s *Service) deleteDocumentHandler(c *gin.Context) {
	id := strings.TrimSpace(c.Param("id"))
	if id == "" {
		response.WriteError(c, response.ErrBadRequest("文档 ID 不能为空"))
		return
	}
	s.mu.Lock()
	delete(s.documents, id)
	s.mu.Unlock()
	response.WriteOK(c, gin.H{})
}

func (s *Service) documentContext(ids []string) string {
	s.mu.Lock()
	defer s.mu.Unlock()
	var builder strings.Builder
	for _, id := range ids {
		item, ok := s.documents[strings.TrimSpace(id)]
		if !ok {
			continue
		}
		remaining := maxDocumentContext - builder.Len()
		if remaining <= 0 {
			break
		}
		content := item.content
		if len(content) > remaining {
			content = content[:remaining]
		}
		builder.WriteString("\n[" + item.meta.Name + "]\n")
		builder.WriteString(content)
	}
	return strings.TrimSpace(builder.String())
}

var fencedBlockRegex = regexp.MustCompile("(?s)```(?:json|JSON)?\\s*(.*?)\\s*```")

func looksLikeActionSlice(actions []json.RawMessage) bool {
	if len(actions) == 0 {
		return false
	}
	var first map[string]json.RawMessage
	if json.Unmarshal(actions[0], &first) != nil {
		return false
	}
	_, hasOp := first["op"]
	return hasOp
}

func parsePayloadCandidate(candidate string) (assistantPayload, bool) {
	var payload assistantPayload
	if json.Unmarshal([]byte(candidate), &payload) == nil {
		if payload.Reply != "" || len(payload.Actions) > 0 || payload.SVG != "" || payload.ImageEdit != nil {
			return payload, true
		}
	}
	var rawActions []json.RawMessage
	if json.Unmarshal([]byte(candidate), &rawActions) == nil && looksLikeActionSlice(rawActions) {
		return assistantPayload{Actions: rawActions}, true
	}
	return assistantPayload{}, false
}

func findBalancedJSONSpans(s string) [][2]int {
	var spans [][2]int
	inString := false
	escaped := false
	depth := 0
	start := -1
	var opener byte
	for i := 0; i < len(s); i++ {
		ch := s[i]
		if inString {
			if escaped {
				escaped = false
				continue
			}
			if ch == '\\' {
				escaped = true
				continue
			}
			if ch == '"' {
				inString = false
			}
			continue
		}
		if ch == '"' {
			inString = true
			continue
		}
		if depth == 0 && (ch == '{' || ch == '[') {
			depth = 1
			start = i
			opener = ch
			continue
		}
		if depth > 0 {
			if ch == opener {
				depth++
			} else if (opener == '{' && ch == '}') || (opener == '[' && ch == ']') {
				depth--
				if depth == 0 && start >= 0 {
					spans = append(spans, [2]int{start, i + 1})
					start = -1
				}
			}
		}
	}
	return spans
}

func extractAssistantPayload(raw string) (assistantPayload, bool) {
	trimmed := strings.TrimSpace(raw)
	if trimmed == "" {
		return assistantPayload{}, false
	}
	if payload, ok := parsePayloadCandidate(trimmed); ok {
		if strings.TrimSpace(payload.Reply) == "" && len(payload.Actions) > 0 {
			payload.Reply = "已生成配置方案，点击下方「应用到画布」即可渲染到当前画布。"
		}
		return payload, true
	}

	matches := fencedBlockRegex.FindAllStringSubmatchIndex(trimmed, -1)
	for i := len(matches) - 1; i >= 0; i-- {
		m := matches[i]
		if len(m) < 4 {
			continue
		}
		block := strings.TrimSpace(trimmed[m[2]:m[3]])
		if payload, ok := parsePayloadCandidate(block); ok {
			if strings.TrimSpace(payload.Reply) == "" {
				outside := strings.TrimSpace(strings.TrimSpace(trimmed[:m[0]]) + "\n" + strings.TrimSpace(trimmed[m[1]:]))
				if outside != "" {
					payload.Reply = outside
				} else if len(payload.Actions) > 0 {
					payload.Reply = "已生成配置方案，点击下方「应用到画布」即可渲染到当前画布。"
				}
			}
			return payload, true
		}
	}

	spans := findBalancedJSONSpans(trimmed)
	for i := len(spans) - 1; i >= 0; i-- {
		span := spans[i]
		candidate := strings.TrimSpace(trimmed[span[0]:span[1]])
		if payload, ok := parsePayloadCandidate(candidate); ok {
			if strings.TrimSpace(payload.Reply) == "" {
				outside := strings.TrimSpace(strings.TrimSpace(trimmed[:span[0]]) + "\n" + strings.TrimSpace(trimmed[span[1]:]))
				if outside != "" {
					payload.Reply = outside
				} else if len(payload.Actions) > 0 {
					payload.Reply = "已生成配置方案，点击下方「应用到画布」即可渲染到当前画布。"
				}
			}
			return payload, true
		}
	}

	return assistantPayload{}, false
}

func extractInlineSVG(raw string) string {
	lower := strings.ToLower(raw)
	start := strings.Index(lower, "<svg")
	if start < 0 {
		return ""
	}
	endRel := strings.LastIndex(lower[start:], "</svg>")
	if endRel < 0 {
		return ""
	}
	return strings.TrimSpace(raw[start : start+endRel+len("</svg>")])
}
