package resourcefile

import (
	"context"
	"io"
	"mime"
	"path"
	"strings"
	"time"

	"harns-platform/pkg/twin/apis"
	"harns-platform/pkg/twin/apis/response"
	"harns-platform/pkg/twin/file"
	"harns-platform/pkg/twin/logging"
)

// Service implements file library business logic.
type Service struct {
	store    Store
	objStore file.ObjectStore
}

func NewService(store Store, objStore file.ObjectStore) *Service {
	return &Service{store: store, objStore: objStore}
}

func (s *Service) List(ctx context.Context, q FileListQuery) (*apis.PageResult[*FileAsset], error) {
	defer logging.Trace("resourcefile.List", "keyword", q.Keyword, "fileType", q.FileType)()
	q.NormalizeOrAll()
	items, total, err := s.store.List(ctx, q)
	if err != nil {
		return nil, err
	}
	for _, item := range items {
		s.populateURL(item)
	}
	return apis.NewPageResult(items, total, q.PageQuery), nil
}

func (s *Service) Get(ctx context.Context, id string) (*FileAsset, error) {
	defer logging.Trace("resourcefile.Get", "id", id)()
	item, err := s.store.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}
	s.populateURL(item)
	return item, nil
}

func (s *Service) Create(ctx context.Context, req CreateFileRequest, operator string) (*FileAsset, error) {
	defer logging.Trace("resourcefile.Create", "fileName", req.FileName, "fileType", req.FileType)()
	fileName := sanitizeFileName(req.FileName)
	if fileName == "" {
		return nil, response.ErrBadRequest("文件名不能为空")
	}
	filePath, err := normalizeFilePath(req.FilePath)
	if err != nil {
		return nil, err
	}
	if req.FileSize < 0 {
		return nil, response.ErrBadRequest("文件大小不能为负数")
	}
	name := strings.TrimSpace(req.Name)
	if name == "" {
		name = strings.TrimSuffix(fileName, path.Ext(fileName))
	}
	if name == "" {
		name = fileName
	}
	postfix := NormalizePostfix(req.Postfix)
	if postfix == "" {
		postfix = NormalizePostfix(path.Ext(fileName))
	}
	mimeType := strings.TrimSpace(req.MimeType)
	if mimeType == "" && postfix != "" {
		mimeType = mime.TypeByExtension("." + postfix)
	}
	if mimeType == "" {
		mimeType = "application/octet-stream"
	}
	fileType := NormalizeFileType(req.FileType)
	if fileType == "" {
		sample := s.readSample(ctx, filePath)
		fileType = DetectFileType(fileName, mimeType, sample)
	}
	if !IsValidFileType(fileType) {
		return nil, response.ErrBadRequest("无效的文件类型")
	}
	now := time.Now().UTC()
	item := &FileAsset{
		ID:          apis.NewID(),
		Name:        name,
		Description: strings.TrimSpace(req.Description),
		FileName:    fileName,
		FilePath:    filePath,
		FileSize:    req.FileSize,
		FileType:    fileType,
		Postfix:     postfix,
		MimeType:    mimeType,
		CreatedBy:   operator,
		UpdatedBy:   operator,
		CreatedAt:   now,
		UpdatedAt:   now,
	}
	if err := s.store.Create(ctx, item); err != nil {
		return nil, err
	}
	s.populateURL(item)
	return item, nil
}

func (s *Service) Update(ctx context.Context, id string, req UpdateFileRequest, operator string) (*FileAsset, error) {
	defer logging.Trace("resourcefile.Update", "id", id)()
	item, err := s.store.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}
	name := strings.TrimSpace(req.Name)
	if name == "" {
		return nil, response.ErrBadRequest("文件显示名称不能为空")
	}
	item.Name = name
	item.Description = strings.TrimSpace(req.Description)
	if raw := strings.TrimSpace(req.FileType); raw != "" {
		fileType := NormalizeFileType(raw)
		if !IsValidFileType(fileType) {
			return nil, response.ErrBadRequest("无效的文件类型")
		}
		item.FileType = fileType
	}
	item.UpdatedBy = operator
	item.UpdatedAt = time.Now().UTC()
	if err := s.store.Update(ctx, item); err != nil {
		return nil, err
	}
	s.populateURL(item)
	return item, nil
}

func (s *Service) Delete(ctx context.Context, id string) error {
	defer logging.Trace("resourcefile.Delete", "id", id)()
	item, err := s.store.GetByID(ctx, id)
	if err != nil {
		return err
	}
	if err := s.store.Delete(ctx, id); err != nil {
		return err
	}
	if s.objStore != nil && item.FilePath != "" {
		if err := s.objStore.Delete(ctx, item.FilePath); err != nil {
			logging.WarnS("delete file object failed", "id", id, "path", item.FilePath, "err", err)
		}
	}
	return nil
}

func (s *Service) BatchDelete(ctx context.Context, ids []string) (*BatchDeleteFilesResponse, error) {
	defer logging.Trace("resourcefile.BatchDelete", "count", len(ids))()
	seen := make(map[string]struct{}, len(ids))
	res := &BatchDeleteFilesResponse{
		SucceededIDs: make([]string, 0, len(ids)),
		Failed:       make([]BatchDeleteFileFailure, 0),
	}
	for _, rawID := range ids {
		id := strings.TrimSpace(rawID)
		if id == "" {
			continue
		}
		if _, ok := seen[id]; ok {
			continue
		}
		seen[id] = struct{}{}
		if err := s.Delete(ctx, id); err != nil {
			msg := err.Error()
			if msg == "" {
				msg = "删除文件失败"
			}
			res.Failed = append(res.Failed, BatchDeleteFileFailure{FileID: id, Message: msg})
			continue
		}
		res.SucceededIDs = append(res.SucceededIDs, id)
	}
	if len(seen) == 0 {
		return nil, response.ErrBadRequest("请选择要删除的文件")
	}
	return res, nil
}

func (s *Service) populateURL(item *FileAsset) {
	if item == nil {
		return
	}
	if item.FilePath == "" {
		item.FileURL = ""
		return
	}
	if s.objStore != nil {
		item.FileURL = s.objStore.AccessURL(item.FilePath)
		return
	}
	item.FileURL = "/api/v1/files/" + strings.TrimPrefix(item.FilePath, "/")
}

func (s *Service) readSample(ctx context.Context, filePath string) []byte {
	if s.objStore == nil {
		return nil
	}
	rc, _, _, err := s.objStore.Get(ctx, filePath)
	if err != nil {
		return nil
	}
	defer func() { _ = rc.Close() }()
	data, err := io.ReadAll(io.LimitReader(rc, 64*1024))
	if err != nil {
		return nil
	}
	return data
}

func sanitizeFileName(raw string) string {
	name := strings.TrimSpace(raw)
	name = strings.ReplaceAll(name, "\\", "/")
	name = path.Base(name)
	if name == "." || name == "/" {
		return ""
	}
	return name
}

func normalizeFilePath(raw string) (string, error) {
	value := strings.TrimSpace(raw)
	if value == "" {
		return "", response.ErrBadRequest("文件路径不能为空")
	}
	value = strings.TrimPrefix(value, "/")
	if strings.Contains(value, "..") || strings.Contains(value, "\\") {
		return "", response.ErrBadRequest("无效的文件路径")
	}
	cleaned := strings.TrimPrefix(path.Clean("/"+value), "/")
	if !strings.HasPrefix(cleaned, "files/") || len(cleaned) <= len("files/") {
		return "", response.ErrBadRequest("文件路径必须位于 files/ 目录下")
	}
	return cleaned, nil
}
