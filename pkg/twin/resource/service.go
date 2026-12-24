package resource

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"path"
	"strings"
	"time"

	"harns-platform/pkg/twin/apis"
	"harns-platform/pkg/twin/apis/response"
	"harns-platform/pkg/twin/file"
)

// Service implements category and resource asset business logic.
type Service struct {
	store    Store
	objStore file.ObjectStore
}

func NewService(store Store, objStore file.ObjectStore) *Service {
	return &Service{store: store, objStore: objStore}
}

// ── Category CRUD ──

func (s *Service) ListCategories(ctx context.Context, q CategoryListQuery) (*apis.PageResult[*Category], error) {
	q.Normalize()
	items, total, err := s.store.ListCategories(ctx, q)
	if err != nil {
		return nil, err
	}
	return &apis.PageResult[*Category]{
		List:     items,
		Total:    total,
		Page:     q.Page,
		PageSize: q.PageSize,
	}, nil
}

func (s *Service) GetCategory(ctx context.Context, id string) (*Category, error) {
	return s.store.GetCategoryByID(ctx, id)
}

func (s *Service) CreateCategory(ctx context.Context, req CreateCategoryRequest) (*Category, error) {
	name := strings.TrimSpace(req.Name)
	if name == "" {
		return nil, response.ErrBadRequest("分类名称不能为空")
	}
	cat := &Category{
		ID:          apis.NewID(),
		Name:        name,
		Description: strings.TrimSpace(req.Description),
	}
	if err := s.store.CreateCategory(ctx, cat); err != nil {
		return nil, err
	}
	return cat, nil
}

func (s *Service) UpdateCategory(ctx context.Context, id string, req UpdateCategoryRequest) (*Category, error) {
	name := strings.TrimSpace(req.Name)
	if name == "" {
		return nil, response.ErrBadRequest("分类名称不能为空")
	}
	cat := &Category{
		ID:          id,
		Name:        name,
		Description: strings.TrimSpace(req.Description),
	}
	if err := s.store.UpdateCategory(ctx, cat); err != nil {
		return nil, err
	}
	return cat, nil
}

func (s *Service) DeleteCategory(ctx context.Context, id string) error {
	refCount, err := s.store.CountAssetsByCategory(ctx, id)
	if err != nil {
		return err
	}
	if refCount > 0 {
		return response.ErrConflict("该分类下仍有资源资产，无法直接删除")
	}
	return s.store.DeleteCategory(ctx, id)
}

// ── Resource Asset CRUD ──

func (s *Service) ListAssets(ctx context.Context, q AssetListQuery) (*apis.PageResult[*Asset], error) {
	q.Normalize()
	items, total, err := s.store.ListAssets(ctx, q)
	if err != nil {
		return nil, err
	}
	return &apis.PageResult[*Asset]{
		List:     items,
		Total:    total,
		Page:     q.Page,
		PageSize: q.PageSize,
	}, nil
}

func (s *Service) GetAssetDetail(ctx context.Context, id string) (*AssetDetail, error) {
	meta, err := s.store.GetAssetByID(ctx, id)
	if err != nil {
		return nil, err
	}
	detail := &AssetDetail{Meta: meta}
	if meta.DocFileID != "" && s.objStore != nil {
		key := docObjectKey(meta.DocFileID)
		rc, _, _, err := s.objStore.Get(ctx, key)
		if err == nil {
			defer func() { _ = rc.Close() }()
			if data, readErr := io.ReadAll(rc); readErr == nil && json.Valid(data) {
				detail.Content = json.RawMessage(data)
			}
		} else if !errors.Is(err, file.ErrNotFound) {
			return nil, response.ErrInternal("读取资产内容失败")
		}
	}
	return detail, nil
}

// resolveOrCreateCategory resolves categoryId or finds/creates a category by categoryName.
func (s *Service) resolveOrCreateCategory(ctx context.Context, rawID, rawName string) (string, string, error) {
	catID := strings.TrimSpace(rawID)
	catName := strings.TrimSpace(rawName)

	if catID != "" {
		cat, err := s.store.GetCategoryByID(ctx, catID)
		if err == nil {
			return cat.ID, cat.Name, nil
		}
		if catName == "" {
			return "", "", err
		}
	}

	if catName == "" {
		return "", "", nil
	}

	// 先按名称查找是否已有同名分类，避免重复创建
	existingList, _, err := s.store.ListCategories(ctx, CategoryListQuery{
		PageQuery: apis.PageQuery{Page: 1, PageSize: 100},
		Keyword:   catName,
	})
	if err != nil {
		return "", "", err
	}
	for _, item := range existingList {
		if strings.EqualFold(strings.TrimSpace(item.Name), catName) {
			return item.ID, item.Name, nil
		}
	}

	created, err := s.CreateCategory(ctx, CreateCategoryRequest{Name: catName})
	if err != nil {
		return "", "", err
	}
	return created.ID, created.Name, nil
}

func (s *Service) CreateAsset(ctx context.Context, req CreateAssetRequest, operator string) (*Asset, error) {
	kind := strings.TrimSpace(req.Kind)
	if !validKinds[kind] {
		return nil, response.ErrBadRequest("无效的资源库类型 kind")
	}
	name := strings.TrimSpace(req.Name)
	if name == "" {
		return nil, response.ErrBadRequest("资源名称不能为空")
	}
	imageFilePath, err := normalizeImageFilePath(req.ImageFilePath)
	if err != nil {
		return nil, err
	}
	if kind == "image" && imageFilePath == "" {
		return nil, response.ErrBadRequest("请上传图片文件")
	}
	if kind != "image" {
		imageFilePath = ""
	}
	mode := normalizeCanvasMode(req.CanvasMode, kind)
	catID, catName, err := s.resolveOrCreateCategory(ctx, req.CategoryID, req.CategoryName)
	if err != nil {
		return nil, err
	}

	now := time.Now().UTC()
	asset := &Asset{
		ID:            apis.NewID(),
		Kind:          kind,
		Name:          name,
		CategoryID:    catID,
		CategoryName:  catName,
		Description:   strings.TrimSpace(req.Description),
		Tags:          nonNilSlice(req.Tags),
		Fonts:         nonNilSlice(req.Fonts),
		CanvasMode:    mode,
		ImageFilePath: imageFilePath,
		CreatedBy:     operator,
		UpdatedBy:     operator,
		CreatedAt:     now,
		UpdatedAt:     now,
	}
	if err := s.store.CreateAsset(ctx, asset); err != nil {
		return nil, err
	}
	populateAssetURLs(asset)
	return asset, nil
}

func (s *Service) UpdateAsset(ctx context.Context, id string, req UpdateAssetRequest, operator string) (*Asset, error) {
	existing, err := s.store.GetAssetByID(ctx, id)
	if err != nil {
		return nil, err
	}
	name := strings.TrimSpace(req.Name)
	if name == "" {
		return nil, response.ErrBadRequest("资源名称不能为空")
	}
	catID, catName, err := s.resolveOrCreateCategory(ctx, req.CategoryID, req.CategoryName)
	if err != nil {
		return nil, err
	}

	existing.Name = name
	existing.CategoryID = catID
	existing.CategoryName = catName
	existing.Description = strings.TrimSpace(req.Description)
	if req.Tags != nil {
		existing.Tags = nonNilSlice(req.Tags)
	}
	if req.Fonts != nil {
		existing.Fonts = nonNilSlice(req.Fonts)
	}
	if strings.TrimSpace(req.CanvasMode) != "" {
		existing.CanvasMode = normalizeCanvasMode(req.CanvasMode, existing.Kind)
	}
	if strings.TrimSpace(req.ImageFilePath) != "" {
		imageFilePath, err := normalizeImageFilePath(req.ImageFilePath)
		if err != nil {
			return nil, err
		}
		if imageFilePath != "" {
			existing.ImageFilePath = imageFilePath
		}
	}
	existing.UpdatedBy = operator
	existing.UpdatedAt = time.Now().UTC()

	if err := s.store.UpdateAsset(ctx, existing); err != nil {
		return nil, err
	}
	populateAssetURLs(existing)
	return existing, nil
}

func (s *Service) SaveAssetDesign(ctx context.Context, id string, input SaveAssetInput, operator string) (*Asset, error) {
	existing, err := s.store.GetAssetByID(ctx, id)
	if err != nil {
		return nil, err
	}
	if len(input.DocData) == 0 {
		return nil, response.ErrBadRequest("请上传资产 JSON 文件（字段名 file）")
	}
	if !json.Valid(input.DocData) {
		return nil, response.ErrBadRequest("资产文件内容不是合法的 JSON")
	}
	if s.objStore == nil {
		return nil, response.ErrInternal("未配置文件存储服务")
	}

	docFileID := apis.NewID()
	docKey := docObjectKey(docFileID)
	if err := s.objStore.Put(ctx, docKey, input.DocData, "application/json"); err != nil {
		return nil, response.ErrInternal("保存资产 JSON 失败: " + err.Error())
	}

	var thumbFileID string
	if len(input.IconData) > 0 {
		thumbFileID = apis.NewID()
		thumbKey := thumbObjectKey(thumbFileID)
		if err := s.objStore.Put(ctx, thumbKey, input.IconData, "image/png"); err != nil {
			_ = s.objStore.Delete(ctx, docKey)
			return nil, response.ErrInternal("保存缩略图失败: " + err.Error())
		}
	}

	if n := strings.TrimSpace(input.Name); n != "" {
		existing.Name = n
	}
	if input.CategoryID != nil {
		catID := strings.TrimSpace(*input.CategoryID)
		if catID != "" {
			cat, err := s.store.GetCategoryByID(ctx, catID)
			if err != nil {
				return nil, err
			}
			existing.CategoryID = catID
			existing.CategoryName = cat.Name
		} else {
			existing.CategoryID = ""
			existing.CategoryName = ""
		}
	}
	if input.Description != nil {
		existing.Description = strings.TrimSpace(*input.Description)
	}
	if input.HasTags {
		existing.Tags = nonNilSlice(input.Tags)
	}
	if input.HasFonts {
		existing.Fonts = nonNilSlice(input.Fonts)
	}
	if input.StateCount != nil {
		existing.StateCount = *input.StateCount
	}
	if input.DataBindingCount != nil {
		existing.DataBindingCount = *input.DataBindingCount
	}
	if input.AnimBindingCount != nil {
		existing.AnimBindingCount = *input.AnimBindingCount
	}

	existing.DocFileID = docFileID
	if thumbFileID != "" {
		existing.ThumbnailFileID = thumbFileID
	}
	existing.UpdatedBy = operator
	existing.UpdatedAt = time.Now().UTC()

	if err := s.store.UpdateAsset(ctx, existing); err != nil {
		return nil, err
	}
	populateAssetURLs(existing)
	return existing, nil
}

func (s *Service) DuplicateAsset(ctx context.Context, id string, req DuplicateAssetRequest, operator string) (*Asset, error) {
	src, err := s.store.GetAssetByID(ctx, id)
	if err != nil {
		return nil, err
	}
	name := strings.TrimSpace(req.Name)
	if name == "" {
		name = src.Name + " 副本"
	}

	var newDocFileID, newThumbFileID string
	if s.objStore != nil {
		if src.DocFileID != "" {
			if rc, ct, _, err := s.objStore.Get(ctx, docObjectKey(src.DocFileID)); err == nil {
				data, readErr := io.ReadAll(rc)
				_ = rc.Close()
				if readErr == nil && len(data) > 0 {
					newDocFileID = apis.NewID()
					if ct == "" {
						ct = "application/json"
					}
					if putErr := s.objStore.Put(ctx, docObjectKey(newDocFileID), data, ct); putErr != nil {
						return nil, response.ErrInternal("复制资产文件失败")
					}
				}
			}
		}
		if src.ThumbnailFileID != "" {
			if rc, ct, _, err := s.objStore.Get(ctx, thumbObjectKey(src.ThumbnailFileID)); err == nil {
				data, readErr := io.ReadAll(rc)
				_ = rc.Close()
				if readErr == nil && len(data) > 0 {
					newThumbFileID = apis.NewID()
					if ct == "" {
						ct = "image/png"
					}
					_ = s.objStore.Put(ctx, thumbObjectKey(newThumbFileID), data, ct)
				}
			}
		}
	}

	var newImageFilePath string
	if src.ImageFilePath != "" && s.objStore != nil {
		if rc, ct, _, err := s.objStore.Get(ctx, src.ImageFilePath); err == nil {
			data, readErr := io.ReadAll(rc)
			_ = rc.Close()
			if readErr == nil && len(data) > 0 {
				ext := path.Ext(src.ImageFilePath)
				if ext == "" {
					ext = ".png"
				}
				newImageFilePath = "images/" + apis.NewID() + ext
				if ct == "" {
					ct = "application/octet-stream"
				}
				if putErr := s.objStore.Put(ctx, newImageFilePath, data, ct); putErr != nil {
					return nil, response.ErrInternal("复制图片文件失败")
				}
			}
		}
	}

	now := time.Now().UTC()
	dup := &Asset{
		ID:               apis.NewID(),
		Kind:             src.Kind,
		Name:             name,
		CategoryID:       src.CategoryID,
		CategoryName:     src.CategoryName,
		Description:      src.Description,
		Tags:             append([]string{}, src.Tags...),
		Fonts:            append([]string{}, src.Fonts...),
		CanvasMode:       src.CanvasMode,
		DocFileID:        newDocFileID,
		ThumbnailFileID:  newThumbFileID,
		ImageFilePath:    newImageFilePath,
		StateCount:       src.StateCount,
		DataBindingCount: src.DataBindingCount,
		AnimBindingCount: src.AnimBindingCount,
		CreatedBy:        operator,
		UpdatedBy:        operator,
		CreatedAt:        now,
		UpdatedAt:        now,
	}
	if err := s.store.CreateAsset(ctx, dup); err != nil {
		return nil, err
	}
	populateAssetURLs(dup)
	return dup, nil
}

func (s *Service) DeleteAsset(ctx context.Context, id string) error {
	existing, err := s.store.GetAssetByID(ctx, id)
	if err != nil {
		return err
	}
	if err := s.store.DeleteAsset(ctx, id); err != nil {
		return err
	}
	if s.objStore != nil {
		if existing.DocFileID != "" {
			_ = s.objStore.Delete(ctx, docObjectKey(existing.DocFileID))
		}
		if existing.ThumbnailFileID != "" {
			_ = s.objStore.Delete(ctx, thumbObjectKey(existing.ThumbnailFileID))
		}
		if existing.ImageFilePath != "" {
			_ = s.objStore.Delete(ctx, existing.ImageFilePath)
		}
	}
	return nil
}

func normalizeCanvasMode(raw, kind string) string {
	m := strings.ToLower(strings.TrimSpace(raw))
	if m == "2d" || m == "3d" {
		return m
	}
	if kind == "model" || kind == "composite-model" || kind == "special" {
		return "3d"
	}
	return "2d"
}

func nonNilSlice(in []string) []string {
	if in == nil {
		return []string{}
	}
	return in
}

func docObjectKey(fileID string) string {
	return "symbols/" + fileID + ".json"
}

func thumbObjectKey(fileID string) string {
	return "symbols/" + fileID + ".png"
}

func populateAssetURLs(a *Asset) {
	if a.DocFileID != "" {
		a.DocURL = "/api/v1/files/" + docObjectKey(a.DocFileID)
	} else {
		a.DocURL = ""
	}
	if a.ThumbnailFileID != "" {
		a.ThumbnailURL = "/api/v1/files/" + thumbObjectKey(a.ThumbnailFileID)
	} else {
		a.ThumbnailURL = ""
	}
	if a.ImageFilePath != "" {
		a.ImageURL = "/api/v1/files/" + a.ImageFilePath
	} else {
		a.ImageURL = ""
	}
}

func normalizeImageFilePath(raw string) (string, error) {
	p := strings.TrimPrefix(strings.TrimSpace(raw), "/")
	if p == "" {
		return "", nil
	}
	if !strings.HasPrefix(p, "images/") || len(p) <= len("images/") || strings.Contains(p, "..") || strings.Contains(p, "\\") {
		return "", response.ErrBadRequest("无效的图片文件路径")
	}
	return p, nil
}
