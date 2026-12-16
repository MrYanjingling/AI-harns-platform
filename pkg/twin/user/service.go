package user

import (
	"context"
	"strings"
	"time"

	"golang.org/x/crypto/bcrypt"

	"harns-platform/pkg/twin/apis"
	"harns-platform/pkg/twin/apis/response"
)

// SessionInvalidator revokes active sessions when a user is disabled, deleted, or password-reset.
type SessionInvalidator interface {
	InvalidateUserSessions(ctx context.Context, userID string)
}

// Service implements user management business logic.
type Service struct {
	store       Store
	invalidator SessionInvalidator
}

func NewService(store Store) *Service {
	return &Service{store: store}
}

func (s *Service) SetSessionInvalidator(inv SessionInvalidator) {
	s.invalidator = inv
}

func (s *Service) List(ctx context.Context, q ListQuery) (*apis.PageResult[*User], error) {
	q.Normalize()
	items, total, err := s.store.List(ctx, q)
	if err != nil {
		return nil, err
	}
	return &apis.PageResult[*User]{
		List:     items,
		Total:    total,
		Page:     q.Page,
		PageSize: q.PageSize,
	}, nil
}

func (s *Service) GetByID(ctx context.Context, id string) (*User, error) {
	return s.store.GetByID(ctx, id)
}

func (s *Service) GetByUserName(ctx context.Context, userName string) (*User, error) {
	return s.store.GetByUserName(ctx, userName)
}

func (s *Service) Create(ctx context.Context, req CreateUserRequest, operator string) (*User, error) {
	userName := strings.TrimSpace(req.UserName)
	userNo := strings.TrimSpace(req.UserNo)
	if userNo == "" {
		userNo = userName
	}
	status := req.Status
	if status == "" {
		status = StatusEnabled
	}
	if status != StatusEnabled && status != StatusDisabled {
		return nil, response.ErrBadRequest("无效的用户状态，仅支持 enabled / disabled")
	}
	hash, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
	if err != nil {
		return nil, response.ErrInternal("密码加密失败")
	}
	now := time.Now()
	u := &User{
		Meta: apis.Meta{
			ID:          apis.NewID(),
			Version:     0,
			CreatedUser: operator,
			UpdatedUser: operator,
			CreatedTime: now,
			UpdatedTime: now,
		},
		UserName:    userName,
		Password:    string(hash),
		UserNo:      userNo,
		NickName:    strings.TrimSpace(req.NickName),
		Gender:      strings.TrimSpace(req.Gender),
		Mail:        strings.TrimSpace(req.Mail),
		Phone:       strings.TrimSpace(req.Phone),
		Note:        strings.TrimSpace(req.Note),
		ExpireTimes: req.ExpireTimes,
		Status:      status,
	}
	if err := s.store.Create(ctx, u); err != nil {
		return nil, err
	}
	return u, nil
}

func (s *Service) Update(ctx context.Context, id string, req UpdateUserRequest, operator string) (*User, error) {
	u, err := s.store.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}
	if req.Version >= 0 {
		u.Version = req.Version
	}
	if strings.TrimSpace(req.UserNo) != "" {
		u.UserNo = strings.TrimSpace(req.UserNo)
	}
	u.NickName = strings.TrimSpace(req.NickName)
	u.Gender = strings.TrimSpace(req.Gender)
	u.Mail = strings.TrimSpace(req.Mail)
	u.Phone = strings.TrimSpace(req.Phone)
	u.Note = strings.TrimSpace(req.Note)
	u.ExpireTimes = req.ExpireTimes
	if req.Status != "" {
		if req.Status != StatusEnabled && req.Status != StatusDisabled {
			return nil, response.ErrBadRequest("无效的用户状态")
		}
		u.Status = req.Status
	}
	u.UpdatedUser = operator
	u.UpdatedTime = time.Now()
	if err := s.store.Update(ctx, u); err != nil {
		return nil, err
	}
	if u.Status == StatusDisabled && s.invalidator != nil {
		s.invalidator.InvalidateUserSessions(ctx, u.ID)
	}
	return u, nil
}

func (s *Service) ResetPassword(ctx context.Context, id, newPassword, operator string) error {
	hash, err := bcrypt.GenerateFromPassword([]byte(newPassword), bcrypt.DefaultCost)
	if err != nil {
		return response.ErrInternal("密码加密失败")
	}
	if err := s.store.UpdatePassword(ctx, id, string(hash), operator); err != nil {
		return err
	}
	if s.invalidator != nil {
		s.invalidator.InvalidateUserSessions(ctx, id)
	}
	return nil
}

func (s *Service) UpdateStatus(ctx context.Context, id, status, operator string) error {
	u, err := s.store.GetByID(ctx, id)
	if err != nil {
		return err
	}
	if u.UserName == "admin" && status == StatusDisabled {
		return response.ErrBadRequest("内置超级管理员账号不允许禁用")
	}
	if err := s.store.UpdateStatus(ctx, id, status, operator); err != nil {
		return err
	}
	if status == StatusDisabled && s.invalidator != nil {
		s.invalidator.InvalidateUserSessions(ctx, id)
	}
	return nil
}

func (s *Service) Delete(ctx context.Context, id string) error {
	u, err := s.store.GetByID(ctx, id)
	if err != nil {
		return err
	}
	if u.UserName == "admin" {
		return response.ErrBadRequest("内置超级管理员账号不允许删除")
	}
	if err := s.store.Delete(ctx, id); err != nil {
		return err
	}
	if s.invalidator != nil {
		s.invalidator.InvalidateUserSessions(ctx, id)
	}
	return nil
}

func (s *Service) RecordLoginSuccess(ctx context.Context, id string, at time.Time) error {
	return s.store.RecordLoginSuccess(ctx, id, at)
}

func (s *Service) RecordLoginFailure(ctx context.Context, id string, failures int, lockedUntil *time.Time) error {
	return s.store.RecordLoginFailure(ctx, id, failures, lockedUntil)
}
