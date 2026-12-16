package auth

import (
	"context"
	"testing"
	"time"

	"harns-platform/pkg/twin/apis/response"
	"harns-platform/pkg/twin/user"
)

type memoryUserStore struct {
	users map[string]*user.User
}

func newMemoryUserStore() *memoryUserStore {
	return &memoryUserStore{users: map[string]*user.User{}}
}

func (m *memoryUserStore) List(_ context.Context, _ user.ListQuery) ([]*user.User, int64, error) {
	list := make([]*user.User, 0, len(m.users))
	for _, u := range m.users {
		copyU := *u
		list = append(list, &copyU)
	}
	return list, int64(len(list)), nil
}

func (m *memoryUserStore) GetByID(_ context.Context, id string) (*user.User, error) {
	u, ok := m.users[id]
	if !ok {
		return nil, response.ErrNotFound("用户不存在")
	}
	copyU := *u
	return &copyU, nil
}

func (m *memoryUserStore) GetByUserName(_ context.Context, userName string) (*user.User, error) {
	for _, u := range m.users {
		if u.UserName == userName {
			copyU := *u
			return &copyU, nil
		}
	}
	return nil, response.ErrNotFound("用户不存在")
}

func (m *memoryUserStore) Create(_ context.Context, u *user.User) error {
	for _, existing := range m.users {
		if existing.UserName == u.UserName {
			return response.ErrConflict("用户名已存在")
		}
	}
	copyU := *u
	m.users[u.ID] = &copyU
	return nil
}

func (m *memoryUserStore) Update(_ context.Context, u *user.User) error {
	existing, ok := m.users[u.ID]
	if !ok {
		return response.ErrNotFound("用户不存在")
	}
	if existing.Version != u.Version {
		return response.ErrVersionConflict()
	}
	copyU := *u
	copyU.Version++
	m.users[u.ID] = &copyU
	u.Version = copyU.Version
	return nil
}

func (m *memoryUserStore) UpdatePassword(_ context.Context, id, hash, operator string) error {
	u, ok := m.users[id]
	if !ok {
		return response.ErrNotFound("用户不存在")
	}
	u.Password = hash
	u.UpdatedUser = operator
	return nil
}

func (m *memoryUserStore) UpdateStatus(_ context.Context, id, status, operator string) error {
	u, ok := m.users[id]
	if !ok {
		return response.ErrNotFound("用户不存在")
	}
	u.Status = status
	u.UpdatedUser = operator
	return nil
}

func (m *memoryUserStore) RecordLoginSuccess(_ context.Context, id string, at time.Time) error {
	if u, ok := m.users[id]; ok {
		u.LastLoginTime = &at
		u.LoginFailureTimes = 0
		u.LockedUntil = nil
	}
	return nil
}

func (m *memoryUserStore) RecordLoginFailure(_ context.Context, id string, failures int, lockedUntil *time.Time) error {
	if u, ok := m.users[id]; ok {
		u.LoginFailureTimes = failures
		u.LockedUntil = lockedUntil
	}
	return nil
}

func (m *memoryUserStore) Delete(_ context.Context, id string) error {
	if _, ok := m.users[id]; !ok {
		return response.ErrNotFound("用户不存在")
	}
	delete(m.users, id)
	return nil
}

func TestUserCRUDAndAuthFlow(t *testing.T) {
	ctx := context.Background()
	store := newMemoryUserStore()
	userSvc := user.NewService(store)
	authSvc, err := NewService(userSvc, nil, Config{
		TokenSecret:    "test-secret-key-at-least-32-bytes-long",
		ExpireMinutes:  60,
		MaxLoginFailed: 2,
		LockMinutes:    10,
	})
	if err != nil {
		t.Fatalf("init auth service: %v", err)
	}
	userSvc.SetSessionInvalidator(authSvc)

	created, err := userSvc.Create(ctx, user.CreateUserRequest{
		UserName: "alice",
		Password: "password123",
		NickName: "Alice",
	}, "admin")
	if err != nil {
		t.Fatalf("create user: %v", err)
	}

	// Valid login issues JWT that verifies cleanly
	tok, loggedIn, err := authSvc.Login(ctx, "alice", "password123", "127.0.0.1", "go-test")
	if err != nil {
		t.Fatalf("login failed: %v", err)
	}
	if loggedIn.ID != created.ID || tok == "" {
		t.Fatalf("unexpected login result")
	}
	sess, err := authSvc.Verify(ctx, tok)
	if err != nil || sess.UserName != "alice" {
		t.Fatalf("verify token failed: %v", err)
	}

	// Wrong password twice triggers account lockout
	if _, _, err := authSvc.Login(ctx, "alice", "wrong1", "127.0.0.1", "go-test"); err == nil {
		t.Fatalf("expected invalid credentials error")
	}
	if _, _, err := authSvc.Login(ctx, "alice", "wrong2", "127.0.0.1", "go-test"); err == nil {
		t.Fatalf("expected lockout error")
	}
	if _, _, err := authSvc.Login(ctx, "alice", "password123", "127.0.0.1", "go-test"); err == nil {
		t.Fatalf("expected locked account error even with right password")
	}

	// Update + Delete user
	updated, err := userSvc.Update(ctx, created.ID, user.UpdateUserRequest{
		Version:  created.Version,
		NickName: "Alice Updated",
	}, "admin")
	if err != nil || updated.NickName != "Alice Updated" {
		t.Fatalf("update user failed: %v", err)
	}
	if err := userSvc.Delete(ctx, created.ID); err != nil {
		t.Fatalf("delete user failed: %v", err)
	}
}
