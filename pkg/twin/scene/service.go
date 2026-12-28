package scene

import (
	"context"
	"encoding/json"
	"strings"
	"time"

	"harns-platform/pkg/twin/apis"
	"harns-platform/pkg/twin/apis/response"
)

// Service implements scene business logic backed by Store.
type Service struct {
	store Store
}

func NewService(store Store) *Service {
	return &Service{store: store}
}

type sceneMeta struct {
	Name          string `json:"name"`
	Description   string `json:"description"`
	SceneCategory string `json:"sceneCategory"`
	Version       string `json:"version"`
	ThumbnailURL  string `json:"thumbnailUrl"`
}

func parseSceneMeta(raw []byte) (sceneMeta, error) {
	var meta sceneMeta
	if len(raw) == 0 || !json.Valid(raw) {
		return meta, response.ErrBadRequest("场景内容不是合法的 JSON")
	}
	if err := json.Unmarshal(raw, &meta); err != nil {
		return meta, response.ErrBadRequest("场景内容结构无效")
	}
	meta.Name = strings.TrimSpace(meta.Name)
	meta.Description = strings.TrimSpace(meta.Description)
	meta.SceneCategory = strings.TrimSpace(meta.SceneCategory)
	meta.Version = strings.TrimSpace(meta.Version)
	meta.ThumbnailURL = strings.TrimSpace(meta.ThumbnailURL)
	if meta.Version == "" {
		meta.Version = "1.0.0"
	}
	if meta.SceneCategory == "" {
		meta.SceneCategory = "scada"
	}
	if !validCategories[meta.SceneCategory] {
		return meta, response.ErrBadRequest("无效的场景分类 sceneCategory")
	}
	if meta.Name == "" {
		meta.Name = "未命名场景"
	}
	return meta, nil
}

func jsonValue(v any) json.RawMessage {
	data, _ := json.Marshal(v)
	return data
}

func sceneModeForCategory(category string) string {
	if category == "scene3d" {
		return "3d"
	}
	return "2d"
}

func injectSceneMeta(raw []byte, id, category, name, description string, updatedAt time.Time) ([]byte, error) {
	var obj map[string]json.RawMessage
	if err := json.Unmarshal(raw, &obj); err != nil {
		return nil, response.ErrBadRequest("场景内容必须是 JSON 对象")
	}
	if obj == nil {
		return nil, response.ErrBadRequest("场景内容必须是 JSON 对象")
	}
	ts := updatedAt.UTC().Format(time.RFC3339Nano)
	obj["id"] = jsonValue(id)
	obj["sceneCategory"] = jsonValue(category)
	obj["name"] = jsonValue(name)
	obj["description"] = jsonValue(description)
	obj["mode"] = jsonValue(sceneModeForCategory(category))
	obj["updatedAt"] = jsonValue(ts)
	obj["createdAt"] = jsonValue(ts)
	if _, ok := obj["version"]; !ok {
		obj["version"] = jsonValue("1.0.0")
	}
	data, err := json.Marshal(obj)
	if err != nil {
		return nil, response.ErrInternal("序列化场景失败")
	}
	return data, nil
}

func renderScene(item *Scene) (json.RawMessage, error) {
	data, err := injectSceneMeta(
		item.Content,
		item.ID,
		item.Category,
		item.Name,
		item.Description,
		item.UpdatedAt,
	)
	if err != nil {
		return nil, err
	}
	var obj map[string]json.RawMessage
	if err := json.Unmarshal(data, &obj); err == nil {
		created := item.CreatedAt.UTC().Format(time.RFC3339Nano)
		updated := item.UpdatedAt.UTC().Format(time.RFC3339Nano)
		obj["createdAt"] = jsonValue(created)
		obj["updatedAt"] = jsonValue(updated)
		data, _ = json.Marshal(obj)
	}
	return json.RawMessage(data), nil
}

func countSceneNodes(raw []byte) int {
	var obj struct {
		Nodes2D []json.RawMessage `json:"nodes2d"`
		Nodes3D []json.RawMessage `json:"nodes3d"`
	}
	if err := json.Unmarshal(raw, &obj); err != nil {
		return 0
	}
	return len(obj.Nodes2D) + len(obj.Nodes3D)
}

func (s *Service) List(ctx context.Context, q SceneListQuery) (*apis.PageResult[*SceneSummary], error) {
	q.NormalizeOrAll()
	if q.Category != "" && !validCategories[q.Category] {
		return nil, response.ErrBadRequest("无效的场景分类 category")
	}
	items, total, err := s.store.List(ctx, q)
	if err != nil {
		return nil, err
	}
	list := make([]*SceneSummary, 0, len(items))
	for _, item := range items {
		list = append(list, toSceneSummary(item))
	}
	return apis.NewPageResult(list, total, q.PageQuery), nil
}

func toSceneSummary(item *Scene) *SceneSummary {
	if item == nil {
		return nil
	}
	version := strings.TrimSpace(item.Version)
	if version == "" {
		version = "1.0.0"
	}
	if strings.TrimSpace(item.Mode) == "" {
		item.Mode = sceneModeForCategory(item.Category)
	}
	mode := strings.TrimSpace(item.Mode)
	if mode == "" {
		mode = sceneModeForCategory(item.Category)
	}
	return &SceneSummary{
		ID:            item.ID,
		Version:       version,
		SceneCategory: item.Category,
		Name:          item.Name,
		Description:   item.Description,
		Mode:          mode,
		ThumbnailURL:  item.ThumbnailURL,
		CreatedBy:     item.CreatedBy,
		UpdatedBy:     item.UpdatedBy,
		CreatedAt:     item.CreatedAt,
		UpdatedAt:     item.UpdatedAt,
	}
}

func (s *Service) Get(ctx context.Context, id string) (json.RawMessage, error) {
	item, err := s.store.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}
	return renderScene(item)
}

func (s *Service) Create(ctx context.Context, raw []byte, operator string) (json.RawMessage, error) {
	meta, err := parseSceneMeta(raw)
	if err != nil {
		return nil, err
	}
	now := time.Now().UTC()
	id := apis.NewID()
	content, err := injectSceneMeta(raw, id, meta.SceneCategory, meta.Name, meta.Description, now)
	if err != nil {
		return nil, err
	}
	item := &Scene{
		ID:           id,
		Category:     meta.SceneCategory,
		Name:         meta.Name,
		Description:  meta.Description,
		Mode:         sceneModeForCategory(meta.SceneCategory),
		Version:      meta.Version,
		ThumbnailURL: meta.ThumbnailURL,
		Content:      content,
		NodeCount:    countSceneNodes(content),
		CreatedBy:    operator,
		UpdatedBy:    operator,
		CreatedAt:    now,
		UpdatedAt:    now,
	}
	if err := s.store.Create(ctx, item); err != nil {
		return nil, err
	}
	return renderScene(item)
}

func (s *Service) Update(ctx context.Context, id string, raw []byte, operator string) (json.RawMessage, error) {
	existing, err := s.store.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}
	meta, err := parseSceneMeta(raw)
	if err != nil {
		return nil, err
	}
	now := time.Now().UTC()
	content, err := injectSceneMeta(raw, id, meta.SceneCategory, meta.Name, meta.Description, now)
	if err != nil {
		return nil, err
	}
	existing.Category = meta.SceneCategory
	existing.Name = meta.Name
	existing.Description = meta.Description
	existing.Mode = sceneModeForCategory(meta.SceneCategory)
	existing.Version = meta.Version
	existing.ThumbnailURL = meta.ThumbnailURL
	existing.Content = content
	existing.NodeCount = countSceneNodes(content)
	existing.UpdatedBy = operator
	existing.UpdatedAt = now
	if err := s.store.Update(ctx, existing); err != nil {
		return nil, err
	}
	return renderScene(existing)
}

func (s *Service) Delete(ctx context.Context, id string) error {
	return s.store.Delete(ctx, id)
}

func (s *Service) Duplicate(ctx context.Context, id string, name string, operator string) (json.RawMessage, error) {
	source, err := s.store.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}
	var obj map[string]json.RawMessage
	if err := json.Unmarshal(source.Content, &obj); err != nil || obj == nil {
		return nil, response.ErrInternal("读取场景内容失败")
	}
	newID := apis.NewID()
	nextName := strings.TrimSpace(name)
	if nextName == "" {
		nextName = source.Name + " (副本)"
	}
	now := time.Now().UTC()
	raw, err := injectSceneMeta(source.Content, newID, source.Category, nextName, source.Description, now)
	if err != nil {
		return nil, err
	}
	version := strings.TrimSpace(source.Version)
	if version == "" {
		version = "1.0.0"
	}
	item := &Scene{
		ID:           newID,
		Category:     source.Category,
		Name:         nextName,
		Description:  source.Description,
		Mode:         sceneModeForCategory(source.Category),
		Version:      version,
		ThumbnailURL: source.ThumbnailURL,
		Content:      raw,
		NodeCount:    countSceneNodes(raw),
		CreatedBy:    operator,
		UpdatedBy:    operator,
		CreatedAt:    now,
		UpdatedAt:    now,
	}
	if err := s.store.Create(ctx, item); err != nil {
		return nil, err
	}
	return renderScene(item)
}
