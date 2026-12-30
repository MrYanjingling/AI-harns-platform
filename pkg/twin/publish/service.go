package publish

import (
	"bytes"
	"context"
	"database/sql"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"regexp"
	"strings"
	"sync"
	"time"

	"harns-platform/pkg/twin/apis/response"
	"harns-platform/pkg/twin/bundle"
	"harns-platform/pkg/twin/logging"
	"harns-platform/pkg/twin/publishnode"
	"harns-platform/pkg/twin/rttoken"
)

// RuntimeTargetConfig configures optional one-click HTTP push from Twin Studio to harns-twin-runtime.
type RuntimeTargetConfig struct {
	Endpoint  string `json:"endpoint" yaml:"endpoint"`
	AdminURL  string `json:"admin-url" yaml:"admin-url"`
	RuntimeID string `json:"runtime-id" yaml:"runtime-id"`
	Secret    string `json:"secret" yaml:"secret"`
}

// PreviewResponse combines the dependency scan summary with Studio's configured runtime push target.
type PreviewResponse struct {
	Preview           *bundle.PreviewSummary `json:"preview"`
	RuntimeConfigured bool                   `json:"runtimeConfigured"`
	RuntimeEndpoint   string                 `json:"runtimeEndpoint,omitempty"`
	RuntimeAdminURL   string                 `json:"runtimeAdminUrl,omitempty"`
}

// ExportRequest configures offline `.twinpkg` generation.
type ExportRequest struct {
	Options map[string]any `json:"options,omitempty"`
}

// BatchExportRequest configures batch offline `.twinpkg` generation.
type BatchExportRequest struct {
	SceneIDs []string       `json:"sceneIds"`
	Options  map[string]any `json:"options,omitempty"`
}

// PushRequest configures direct online push of a `.twinpkg` to harns-twin-runtime.
type PushRequest struct {
	NodeIDs     []string                  `json:"nodeIds"`
	Options     map[string]any            `json:"options,omitempty"`
	NodeOptions map[string]map[string]any `json:"nodeOptions,omitempty"`
}

// NodePushResult is one runtime node deployment result.
type NodePushResult struct {
	NodeID          string          `json:"nodeId"`
	NodeName        string          `json:"nodeName"`
	Endpoint        string          `json:"endpoint"`
	Success         bool            `json:"success"`
	Error           string          `json:"error,omitempty"`
	ImportResult    json.RawMessage `json:"importResult,omitempty"`
	RuntimeAdminURL string          `json:"runtimeAdminUrl,omitempty"`
}

// PushResponse wraps the import result returned by harns-twin-runtime.
type PushResponse struct {
	ImportResult    json.RawMessage  `json:"importResult,omitempty"`
	RuntimeAdminURL string           `json:"runtimeAdminUrl,omitempty"`
	Results         []NodePushResult `json:"results,omitempty"`
	Succeeded       int              `json:"succeeded,omitempty"`
	Failed          int              `json:"failed,omitempty"`
}

// PublishedNode identifies one runtime publish node that received the bundle.
type PublishedNode struct {
	NodeID   string
	NodeName string
}

// Service coordinates scene dependency preview, `.twinpkg` export, and online runtime deployment.
type Service struct {
	scanner             *bundle.Scanner
	runtimeCfg          RuntimeTargetConfig
	httpClient          *http.Client
	markPublished       func(ctx context.Context, sceneID, operator string) error
	recordPublished     func(ctx context.Context, sceneID, operator string, nodes []PublishedNode) error
	updateVersion       func(ctx context.Context, sceneID, version string) error
	nodes               *publishnode.Service
	taskDB              *sql.DB
	taskWake            chan struct{}
	workerCancel        context.CancelFunc
	workerWG            sync.WaitGroup
	resolveSceneName    func(ctx context.Context, sceneID string) (string, error)
	resolveSceneVersion func(ctx context.Context, sceneID string) (string, error)
}

func NewService(scanner *bundle.Scanner, runtimeCfg RuntimeTargetConfig) *Service {
	return &Service{
		scanner:    scanner,
		runtimeCfg: runtimeCfg,
		httpClient: &http.Client{Timeout: 90 * time.Second},
	}
}

// SetPublishMarker wires an optional callback used after a successful runtime push.
func (s *Service) SetPublishMarker(fn func(ctx context.Context, sceneID, operator string) error) {
	s.markPublished = fn
}

// SetTaskDB enables persistent async publish tasks and the background worker.
func (s *Service) SetTaskDB(db *sql.DB) {
	s.taskDB = db
	if s.taskWake == nil {
		s.taskWake = make(chan struct{}, 1)
	}
}

// SetSceneNameResolver wires a scene-name lookup used when creating publish tasks.
func (s *Service) SetSceneNameResolver(fn func(ctx context.Context, sceneID string) (string, error)) {
	s.resolveSceneName = fn
}

// SetSceneVersionResolver wires a scene-version lookup used when creating publish tasks.
func (s *Service) SetSceneVersionResolver(fn func(ctx context.Context, sceneID string) (string, error)) {
	s.resolveSceneVersion = fn
}

// SetVersionRecorder wires a callback used to update scene.version after a successful publish.
func (s *Service) SetVersionRecorder(fn func(ctx context.Context, sceneID, version string) error) {
	s.updateVersion = fn
}

// SetPublishedNodesRecorder wires an optional callback used to persist scene -> publish node relations.
func (s *Service) SetPublishedNodesRecorder(
	fn func(ctx context.Context, sceneID, operator string, nodes []PublishedNode) error,
) {
	s.recordPublished = fn
}

// SetPublishNodeService wires the publish node manager for multi-node publishes.
func (s *Service) SetPublishNodeService(svc *publishnode.Service) {
	s.nodes = svc
}

// Preview scans the entry scene and its transitive dependencies for the Studio publish modal.
func (s *Service) Preview(ctx context.Context, sceneID string) (*PreviewResponse, error) {
	defer logging.Trace("publish.Preview", "sceneId", sceneID)()
	summary, err := s.scanner.Preview(ctx, strings.TrimSpace(sceneID))
	if err != nil {
		return nil, err
	}
	ep := strings.TrimRight(strings.TrimSpace(s.runtimeCfg.Endpoint), "/")
	adminURL := strings.TrimRight(strings.TrimSpace(s.runtimeCfg.AdminURL), "/")
	if adminURL == "" && ep != "" {
		adminURL = ep
	}
	return &PreviewResponse{
		Preview:           summary,
		RuntimeConfigured: ep != "" && strings.TrimSpace(s.runtimeCfg.RuntimeID) != "" && strings.TrimSpace(s.runtimeCfg.Secret) != "",
		RuntimeEndpoint:   ep,
		RuntimeAdminURL:   adminURL,
	}, nil
}

func (s *Service) resolveArchiveVersion(ctx context.Context, sceneID string) string {
	if s.resolveSceneVersion != nil {
		if version, err := s.resolveSceneVersion(ctx, sceneID); err == nil && strings.TrimSpace(version) != "" {
			return normalizeReleaseVersion(version)
		}
	}
	return "1.0.0"
}

// BuildArchive builds and marshals a `.twinpkg` ZIP archive in memory, returning the bytes and a suggested filename.
func (s *Service) BuildArchive(
	ctx context.Context,
	sceneID string,
	releaseVersion string,
	options map[string]any,
	operator string,
) ([]byte, string, error) {
	includeCredentials := optionBool(options, "includeCredentials", false)
	return s.buildArchive(ctx, sceneID, releaseVersion, options, operator, includeCredentials)
}

func (s *Service) buildArchive(
	ctx context.Context,
	sceneID string,
	releaseVersion string,
	options map[string]any,
	operator string,
	includeCredentials bool,
) ([]byte, string, error) {
	defer logging.Trace("publish.BuildArchive", "sceneId", sceneID, "operator", operator)()
	ver := normalizeReleaseVersion(releaseVersion)
	if ver == "" {
		ver = "1.0.0"
	}
	built, err := s.scanner.Build(ctx, bundle.BuildOptions{
		EntrySceneID:         strings.TrimSpace(sceneID),
		IncludeRelatedScenes: true,
		IncludeCredentials:   includeCredentials,
		ReleaseVersion:       ver,
		Operator:             operator,
		Options:              options,
	})
	if err != nil {
		return nil, "", err
	}
	zipBytes, err := bundle.MarshalZip(built)
	if err != nil {
		return nil, "", fmt.Errorf("marshal .twinpkg zip: %w", err)
	}

	entryName := sceneID
	for _, sc := range built.Manifest.Scenes {
		if sc.ID == built.Manifest.EntrySceneID && strings.TrimSpace(sc.Name) != "" {
			entryName = sc.Name
			break
		}
	}
	fileName := sanitizeDownloadName(entryName) + "-" + sanitizeDownloadName(ver) + ".twinpkg"
	return zipBytes, fileName, nil
}

// PushToRuntime builds a `.twinpkg` and pushes it to selected runtime nodes.
func (s *Service) PushToRuntime(
	ctx context.Context,
	sceneID string,
	req PushRequest,
	operator string,
) (*PushResponse, error) {
	if len(req.NodeIDs) > 0 {
		return s.pushToNodes(ctx, sceneID, req, operator)
	}
	return s.pushToLegacyRuntime(ctx, sceneID, req, operator)
}

func (s *Service) pushToNodes(
	ctx context.Context,
	sceneID string,
	req PushRequest,
	operator string,
) (*PushResponse, error) {
	defer logging.Trace("publish.PushToNodes", "sceneId", sceneID, "nodeCount", len(req.NodeIDs), "operator", operator)()
	if s.nodes == nil {
		return nil, response.ErrBadRequest("发布节点服务未初始化")
	}
	zipBytes, _, err := s.buildArchive(ctx, sceneID, s.resolveArchiveVersion(ctx, sceneID), req.Options, operator, true)
	if err != nil {
		return nil, err
	}
	results := make([]NodePushResult, 0, len(req.NodeIDs))
	seen := make(map[string]struct{}, len(req.NodeIDs))
	publishedNodes := make([]PublishedNode, 0, len(req.NodeIDs))
	succeeded := 0
	for _, rawID := range req.NodeIDs {
		nodeID := strings.TrimSpace(rawID)
		if nodeID == "" {
			continue
		}
		if _, ok := seen[nodeID]; ok {
			continue
		}
		seen[nodeID] = struct{}{}
		result := NodePushResult{NodeID: nodeID}
		node, getErr := s.nodes.GetByID(ctx, nodeID)
		if getErr != nil {
			result.Error = getErr.Error()
			results = append(results, result)
			continue
		}
		result.NodeName = node.Name
		result.Endpoint = node.Endpoint
		result.RuntimeAdminURL = strings.TrimRight(strings.TrimSpace(node.Endpoint), "/")
		if node.Status != publishnode.StatusEnabled {
			result.Error = "节点已禁用"
			results = append(results, result)
			continue
		}
		token, signErr := rttoken.Sign(node.RuntimeID, node.Secret)
		if signErr != nil {
			result.Error = "生成运行态 API 令牌失败: " + signErr.Error()
			s.recordNodeConnect(ctx, node.ID, publishnode.ConnectStatusFailed)
			results = append(results, result)
			continue
		}
		forceOverrideDatasets := optionBool(req.Options, "forceOverrideDatasets", true)
		importResult, adminURL, pushErr := s.postBundle(ctx, node.Endpoint, token, operator, zipBytes, forceOverrideDatasets)
		if pushErr != nil {
			result.Error = pushErr.Error()
			s.recordNodeConnect(ctx, node.ID, publishnode.ConnectStatusFailed)
			results = append(results, result)
			continue
		}
		result.Success = true
		result.ImportResult = importResult
		if adminURL != "" {
			result.RuntimeAdminURL = adminURL
		}
		s.recordNodeConnect(ctx, node.ID, publishnode.ConnectStatusOK)
		succeeded++
		publishedNodes = append(publishedNodes, PublishedNode{NodeID: node.ID, NodeName: node.Name})
		results = append(results, result)
	}
	failed := len(results) - succeeded
	if succeeded > 0 && s.markPublished != nil {
		if markErr := s.markPublished(ctx, strings.TrimSpace(sceneID), operator); markErr != nil {
			logging.WarnS("mark scene publish status failed", "sceneId", sceneID, "err", markErr)
		}
	}
	if succeeded > 0 && len(publishedNodes) > 0 && s.recordPublished != nil {
		if recordErr := s.recordPublished(ctx, strings.TrimSpace(sceneID), operator, publishedNodes); recordErr != nil {
			logging.WarnS("record scene publish nodes failed", "sceneId", sceneID, "err", recordErr)
		}
	}
	resp := &PushResponse{Results: results, Succeeded: succeeded, Failed: failed}
	if len(results) == 1 && results[0].Success {
		resp.ImportResult = results[0].ImportResult
		resp.RuntimeAdminURL = results[0].RuntimeAdminURL
	}
	return resp, nil
}

func (s *Service) recordNodeConnect(ctx context.Context, nodeID string, status int) {
	if s.nodes == nil || nodeID == "" {
		return
	}
	if err := s.nodes.UpdateConnectStatus(ctx, nodeID, status, time.Now().UTC()); err != nil {
		logging.WarnS("update publish node connect status failed", "nodeId", nodeID, "err", err)
	}
}

func (s *Service) postBundle(
	ctx context.Context,
	endpoint, token, operator string,
	zipBytes []byte,
	forceOverrideDatasets bool,
) (json.RawMessage, string, error) {
	ep := strings.TrimRight(strings.TrimSpace(endpoint), "/")
	if ep == "" {
		return nil, "", fmt.Errorf("运行态地址为空")
	}
	targetURL := fmt.Sprintf("%s/api/v1/bundles/import?forceOverrideDatasets=%t", ep, forceOverrideDatasets)
	httpReq, err := http.NewRequestWithContext(ctx, http.MethodPost, targetURL, bytes.NewReader(zipBytes))
	if err != nil {
		return nil, "", fmt.Errorf("无效的运行态服务地址: %w", err)
	}
	httpReq.Header.Set("Content-Type", "application/octet-stream")
	httpReq.Header.Set("X-Api-Token", token)
	if operator != "" {
		httpReq.Header.Set("X-Deploy-Operator", operator)
	}
	resp, err := s.httpClient.Do(httpReq)
	if err != nil {
		return nil, "", fmt.Errorf("连接运行态服务失败: %w", err)
	}
	defer func() { _ = resp.Body.Close() }()
	rawBody, _ := io.ReadAll(io.LimitReader(resp.Body, 2<<20))
	var env struct {
		Code    int             `json:"code"`
		Message string          `json:"message"`
		Data    json.RawMessage `json:"data"`
	}
	if jsonErr := json.Unmarshal(rawBody, &env); jsonErr != nil {
		return nil, "", fmt.Errorf("运行态返回异常 (%d): %s", resp.StatusCode, strings.TrimSpace(string(rawBody)))
	}
	if resp.StatusCode >= 400 || env.Code != 200 {
		msg := env.Message
		if msg == "" {
			msg = fmt.Sprintf("HTTP %d", resp.StatusCode)
		}
		return nil, "", fmt.Errorf("推送到运行态失败: %s", msg)
	}
	return env.Data, ep, nil
}

func (s *Service) pushToLegacyRuntime(
	ctx context.Context,
	sceneID string,
	req PushRequest,
	operator string,
) (*PushResponse, error) {
	defer logging.Trace("publish.PushToRuntime", "sceneId", sceneID, "operator", operator)()
	ep := strings.TrimRight(strings.TrimSpace(s.runtimeCfg.Endpoint), "/")
	runtimeID := strings.TrimSpace(s.runtimeCfg.RuntimeID)
	secret := strings.TrimSpace(s.runtimeCfg.Secret)
	if ep == "" || runtimeID == "" || secret == "" {
		return nil, response.ErrBadRequest("未配置运行态直推地址、Runtime ID 或密钥，请使用离线包导出或配置发布节点")
	}
	token, err := rttoken.Sign(runtimeID, secret)
	if err != nil {
		return nil, response.ErrBadRequest("生成运行态 API 令牌失败: " + err.Error())
	}
	zipBytes, _, err := s.buildArchive(ctx, sceneID, s.resolveArchiveVersion(ctx, sceneID), req.Options, operator, true)
	if err != nil {
		return nil, err
	}
	forceOverrideDatasets := optionBool(req.Options, "forceOverrideDatasets", true)
	importResult, adminURL, err := s.postBundle(ctx, ep, token, operator, zipBytes, forceOverrideDatasets)
	if err != nil {
		return nil, response.ErrBadRequest(err.Error())
	}
	if configuredAdmin := strings.TrimRight(strings.TrimSpace(s.runtimeCfg.AdminURL), "/"); configuredAdmin != "" {
		adminURL = configuredAdmin
	}
	if s.markPublished != nil {
		if markErr := s.markPublished(ctx, strings.TrimSpace(sceneID), operator); markErr != nil {
			logging.WarnS("mark scene publish status failed", "sceneId", sceneID, "err", markErr)
		}
	}
	return &PushResponse{ImportResult: importResult, RuntimeAdminURL: adminURL}, nil
}

var unsafeFilenameChars = regexp.MustCompile(`[^\p{L}\p{N}._-]+`)

func sanitizeDownloadName(raw string) string {
	cleaned := strings.Trim(unsafeFilenameChars.ReplaceAllString(strings.TrimSpace(raw), "_"), "_")
	if cleaned == "" {
		return "scene"
	}
	return cleaned
}

func contentDispositionAttachment(fileName string) string {
	escaped := url.PathEscape(fileName)
	return fmt.Sprintf(`attachment; filename="%s"; filename*=UTF-8''%s`, fileName, escaped)
}
