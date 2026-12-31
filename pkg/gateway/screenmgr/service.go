package screenmgr

import (
	"context"
	"database/sql"
	"errors"
	"net/url"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/oklog/ulid/v2"

	"harns-platform/pkg/apis"
	"harns-platform/pkg/apis/response"
	"harns-platform/pkg/gateway/validation"
	"harns-platform/pkg/logging"
)

type Service struct {
	store *Store
}

func NewService(store *Store) *Service {
	return &Service{store: store}
}

func (s *Service) GetSettings(ctx context.Context) (*Settings, error) {
	defer logging.Trace("screenmgr.GetSettings")()
	item, err := s.store.GetSettings(ctx)
	if err != nil {
		return nil, response.ErrInternal(err)
	}
	return item, nil
}

func (s *Service) UpdateSettings(ctx context.Context, enabled bool) (*Settings, error) {
	defer logging.Trace("screenmgr.UpdateSettings", "enabled", enabled)()
	item, err := s.store.GetSettings(ctx)
	if err != nil {
		return nil, response.ErrInternal(err)
	}
	item.Enabled = enabled
	if err := s.store.UpdateSettings(ctx, item); err != nil {
		return nil, response.ErrInternal(err)
	}
	return item, nil
}

func (s *Service) List(ctx context.Context, q ListQuery) (*apis.PageResp[*Screen], error) {
	defer logging.Trace("screenmgr.List", "page", q.Page, "pageSize", q.PageSize, "keyword", q.Keyword)()
	q.NormalizeOrAll()
	items, total, err := s.store.List(ctx, q)
	if err != nil {
		return nil, response.ErrInternal(err)
	}
	if q.IsAll() {
		return apis.NewAllPageResp(items, total), nil
	}
	return apis.NewPageResp(items, total, q.PageQuery), nil
}

func (s *Service) Create(ctx context.Context, req SaveRequest) (*Screen, error) {
	defer logging.Trace("screenmgr.Create", "nameZh", req.NameZh)()
	if err := s.ensureEnabled(ctx); err != nil {
		return nil, err
	}
	nameZh, nameEn, rawURL, err := validateScreen(req)
	if err != nil {
		return nil, err
	}
	now := time.Now().UTC()
	item := &Screen{
		ID:          ulid.Make().String(),
		NameZh:      nameZh,
		NameEn:      nameEn,
		URL:         rawURL,
		CreatedTime: now,
		UpdatedTime: now,
	}
	if err := s.store.Create(ctx, item); err != nil {
		return nil, response.ErrInternal(err)
	}
	return item, nil
}

func (s *Service) Update(ctx context.Context, id string, req SaveRequest) (*Screen, error) {
	defer logging.Trace("screenmgr.Update", "id", id, "nameZh", req.NameZh)()
	if err := s.ensureEnabled(ctx); err != nil {
		return nil, err
	}
	nameZh, nameEn, rawURL, err := validateScreen(req)
	if err != nil {
		return nil, err
	}
	item, err := s.store.Get(ctx, strings.TrimSpace(id))
	if errors.Is(err, sql.ErrNoRows) {
		return nil, response.ErrScreenNotFound(id)
	}
	if err != nil {
		return nil, response.ErrInternal(err)
	}
	item.NameZh = nameZh
	item.NameEn = nameEn
	item.URL = rawURL
	item.UpdatedTime = time.Now().UTC()
	if err := s.store.Update(ctx, item); err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return nil, response.ErrScreenNotFound(id)
		}
		return nil, response.ErrInternal(err)
	}
	return item, nil
}

func (s *Service) Delete(ctx context.Context, id string) error {
	defer logging.Trace("screenmgr.Delete", "id", id)()
	if err := s.ensureEnabled(ctx); err != nil {
		return err
	}
	if err := s.store.Delete(ctx, strings.TrimSpace(id)); err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return response.ErrScreenNotFound(id)
		}
		return response.ErrInternal(err)
	}
	return nil
}

func (s *Service) GetPublic(ctx context.Context, id string) (*PublicScreen, error) {
	defer logging.Trace("screenmgr.GetPublic", "id", id)()
	settings, err := s.store.GetSettings(ctx)
	if err != nil {
		return nil, response.ErrInternal(err)
	}
	if !settings.Enabled {
		return nil, response.ErrScreenDisabled()
	}
	item, err := s.store.Get(ctx, strings.TrimSpace(id))
	if errors.Is(err, sql.ErrNoRows) {
		return nil, response.ErrScreenNotFound(id)
	}
	if err != nil {
		return nil, response.ErrInternal(err)
	}
	return &PublicScreen{ID: item.ID, NameZh: item.NameZh, NameEn: item.NameEn, URL: item.URL}, nil
}

func (s *Service) ensureEnabled(ctx context.Context) error {
	settings, err := s.store.GetSettings(ctx)
	if err != nil {
		return response.ErrInternal(err)
	}
	if !settings.Enabled {
		return response.ErrScreenDisabled()
	}
	return nil
}

func validateScreen(req SaveRequest) (string, string, string, error) {
	nameZh := strings.TrimSpace(req.NameZh)
	nameEn := strings.TrimSpace(req.NameEn)
	rawURL := strings.TrimSpace(req.URL)
	issues := make([]validation.FieldIssue, 0, 4)
	if nameZh == "" {
		issues = append(issues, validation.FieldIssue{Field: "nameZh", MsgID: "validate.screen_name_zh_required"})
	} else if utf8.RuneCountInString(nameZh) > maxNameLength {
		issues = append(issues, validation.FieldIssue{Field: "nameZh", MsgID: "validate.screen_name_zh_invalid"})
	}
	if utf8.RuneCountInString(nameEn) > maxNameLength {
		issues = append(issues, validation.FieldIssue{Field: "nameEn", MsgID: "validate.screen_name_en_invalid"})
	}
	if rawURL == "" {
		issues = append(issues, validation.FieldIssue{Field: "url", MsgID: "validate.screen_url_required"})
	} else if !validScreenURL(rawURL) {
		issues = append(issues, validation.FieldIssue{Field: "url", MsgID: "validate.screen_url_invalid"})
	}
	if err := validation.New(issues); err != nil {
		return "", "", "", err
	}
	return nameZh, nameEn, rawURL, nil
}

func validScreenURL(raw string) bool {
	if len(raw) > maxURLLength || strings.ContainsAny(raw, " \t\r\n") {
		return false
	}
	parsed, err := url.Parse(raw)
	if err != nil || parsed.Host == "" {
		return false
	}
	return parsed.Scheme == "http" || parsed.Scheme == "https"
}
