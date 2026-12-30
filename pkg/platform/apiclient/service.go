package apiclient

import (
	"context"
	"crypto/rand"
	"database/sql"
	"encoding/hex"
	"errors"
	"strings"
	"time"

	"github.com/oklog/ulid/v2"

	"harns-platform/pkg/apis"
	"harns-platform/pkg/apis/response"
	"harns-platform/pkg/logging"
	"harns-platform/pkg/platform/apiclient/v1"
	"harns-platform/pkg/platform/principal"
)

type Service struct {
	store *Store
	codec *codec
}

func NewService(store *Store, secret string) (*Service, error) {
	c, err := newCodec(secret)
	if err != nil {
		return nil, err
	}
	return &Service{store: store, codec: c}, nil
}

func generateSecret() (string, error) {
	buf := make([]byte, 32)
	if _, err := rand.Read(buf); err != nil {
		return "", err
	}
	return hex.EncodeToString(buf), nil
}

func generateClientID() string {
	return "ci_" + strings.ToLower(ulid.Make().String())
}

func parseTimePtr(raw *string) (*time.Time, error) {
	if raw == nil {
		return nil, nil
	}
	value := strings.TrimSpace(*raw)
	if value == "" {
		return nil, nil
	}
	layouts := []string{time.RFC3339, "2006-01-02T15:04", "2006-01-02 15:04:05", "2006-01-02 15:04", "2006-01-02"}
	for _, layout := range layouts {
		if t, err := time.ParseInLocation(layout, value, time.Local); err == nil {
			utc := t.UTC()
			return &utc, nil
		}
	}
	return nil, response.ErrAPIClientInvalid("expiresAt")
}

func (s *Service) Create(ctx context.Context, req *v1.CreateClientReq) (*v1.ClientVo, error) {
	defer logging.Trace("apiclient.Create", "name", req.Name)()
	name := strings.TrimSpace(req.Name)
	if name == "" {
		return nil, response.ErrAPIClientInvalid("name")
	}
	clientID := strings.TrimSpace(req.ClientID)
	if clientID == "" {
		clientID = generateClientID()
	}
	dup, err := s.store.ExistsClientID(ctx, clientID, "")
	if err != nil {
		return nil, response.ErrInternal(err)
	}
	if dup {
		return nil, response.ErrAPIClientIDExists(clientID)
	}
	secret := strings.TrimSpace(req.ClientSecret)
	if secret == "" {
		secret, err = generateSecret()
		if err != nil {
			return nil, response.ErrInternal(err)
		}
	}
	encrypted, err := s.codec.encryptString(secret)
	if err != nil {
		return nil, response.ErrInternal(err)
	}
	expiresAt, err := parseTimePtr(req.ExpiresAt)
	if err != nil {
		return nil, err
	}
	status := req.Status
	if status == "" {
		status = StatusEnabled
	}
	now := time.Now().UTC()
	operator := principal.UserID(ctx)
	item := &Client{
		Meta: apis.Meta{
			ID:          ulid.Make().String(),
			Version:     0,
			CreatedUser: operator,
			UpdatedUser: operator,
			CreatedTime: now,
			UpdatedTime: now,
		},
		Name:         name,
		ClientID:     clientID,
		ClientSecret: encrypted,
		ExpiresAt:    expiresAt,
		Status:       status,
		Remark:       strings.TrimSpace(req.Remark),
	}
	if err := s.store.Create(ctx, item); err != nil {
		if strings.Contains(err.Error(), "Duplicate entry") {
			return nil, response.ErrAPIClientIDExists(clientID)
		}
		return nil, response.ErrInternal(err)
	}
	return toClientVo(item, secret), nil
}

func (s *Service) List(ctx context.Context, q v1.ClientQuery) (*apis.PageResp[*v1.ClientVo], error) {
	defer logging.Trace("apiclient.List", "keyword", q.Keyword, "page", q.Page, "pageSize", q.PageSize)()
	q.Normalize()
	items, total, err := s.store.List(ctx, q.PageQuery, q.Keyword)
	if err != nil {
		return nil, response.ErrInternal(err)
	}
	list := make([]*v1.ClientVo, 0, len(items))
	for _, item := range items {
		secret, err := s.codec.decryptString(item.ClientSecret)
		if err != nil {
			return nil, response.ErrInternal(err)
		}
		list = append(list, toClientVo(item, secret))
	}
	return apis.NewPageResp(list, total, q.PageQuery), nil
}

func (s *Service) Get(ctx context.Context, id string) (*v1.ClientVo, error) {
	defer logging.Trace("apiclient.Get", "id", id)()
	item, err := s.store.GetByID(ctx, id)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, response.ErrAPIClientNotFound(id)
	}
	if err != nil {
		return nil, response.ErrInternal(err)
	}
	secret, err := s.codec.decryptString(item.ClientSecret)
	if err != nil {
		return nil, response.ErrInternal(err)
	}
	return toClientVo(item, secret), nil
}

func (s *Service) Update(ctx context.Context, id string, req *v1.UpdateClientReq) (*v1.ClientVo, error) {
	defer logging.Trace("apiclient.Update", "id", id)()
	item, err := s.store.GetByID(ctx, id)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, response.ErrAPIClientNotFound(id)
	}
	if err != nil {
		return nil, response.ErrInternal(err)
	}
	if req.Name != nil {
		name := strings.TrimSpace(*req.Name)
		if name == "" {
			return nil, response.ErrAPIClientInvalid("name")
		}
		item.Name = name
	}
	if req.Remark != nil {
		item.Remark = strings.TrimSpace(*req.Remark)
	}
	if req.Status != nil {
		item.Status = *req.Status
	}
	if req.ExpiresAt != nil {
		expiresAt, err := parseTimePtr(req.ExpiresAt)
		if err != nil {
			return nil, err
		}
		item.ExpiresAt = expiresAt
	}
	now := time.Now().UTC()
	item.Version++
	item.UpdatedUser = principal.UserID(ctx)
	item.UpdatedTime = now
	if err := s.store.Update(ctx, item); err != nil {
		return nil, response.ErrInternal(err)
	}
	secret, err := s.codec.decryptString(item.ClientSecret)
	if err != nil {
		return nil, response.ErrInternal(err)
	}
	return toClientVo(item, secret), nil
}

func (s *Service) RotateSecret(ctx context.Context, id string) (*v1.ClientVo, error) {
	defer logging.Trace("apiclient.RotateSecret", "id", id)()
	item, err := s.store.GetByID(ctx, id)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, response.ErrAPIClientNotFound(id)
	}
	if err != nil {
		return nil, response.ErrInternal(err)
	}
	secret, err := generateSecret()
	if err != nil {
		return nil, response.ErrInternal(err)
	}
	encrypted, err := s.codec.encryptString(secret)
	if err != nil {
		return nil, response.ErrInternal(err)
	}
	item.ClientSecret = encrypted
	item.Version++
	item.UpdatedUser = principal.UserID(ctx)
	item.UpdatedTime = time.Now().UTC()
	if err := s.store.Update(ctx, item); err != nil {
		return nil, response.ErrInternal(err)
	}
	return toClientVo(item, secret), nil
}

func (s *Service) Delete(ctx context.Context, id string) error {
	defer logging.Trace("apiclient.Delete", "id", id)()
	err := s.store.Delete(ctx, id)
	if errors.Is(err, sql.ErrNoRows) {
		return response.ErrAPIClientNotFound(id)
	}
	if err != nil {
		return response.ErrInternal(err)
	}
	return nil
}

func toClientVo(item *Client, secret string) *v1.ClientVo {
	return &v1.ClientVo{
		ID:           item.ID,
		Version:      item.Version,
		Name:         item.Name,
		ClientID:     item.ClientID,
		ClientSecret: secret,
		ExpiresAt:    item.ExpiresAt,
		Status:       item.Status,
		Remark:       item.Remark,
		CreatedUser:  item.CreatedUser,
		UpdatedUser:  item.UpdatedUser,
		CreatedTime:  item.CreatedTime,
		UpdatedTime:  item.UpdatedTime,
	}
}
