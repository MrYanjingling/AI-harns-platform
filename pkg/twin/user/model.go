package user

import (
	"time"

	"harns-platform/pkg/twin/apis"
)

const (
	StatusEnabled  = "enabled"
	StatusDisabled = "disabled"
)

// ListQuery is the paged user list query.
type ListQuery struct {
	apis.PageQuery
	Keyword string `form:"keyword"`
	Status  string `form:"status"`
}

// User represents a platform account stored in MySQL `users` table.
type User struct {
	apis.Meta
	UserName          string     `json:"userName"`
	Password          string     `json:"-"` // bcrypt hash, never serialized
	UserNo            string     `json:"userNo"`
	NickName          string     `json:"nickName"`
	Gender            string     `json:"gender"`
	Mail              string     `json:"mail"`
	Phone             string     `json:"phone"`
	Note              string     `json:"note"`
	LastLoginTime     *time.Time `json:"lastLoginTime"`
	LoginFailureTimes int        `json:"loginFailureTimes"`
	LockedUntil       *time.Time `json:"-"`
	ExpireTimes       int        `json:"expireTimes"`
	Status            string     `json:"status"`
}

// CreateUserRequest defines the payload for creating a new user.
type CreateUserRequest struct {
	UserName    string `json:"userName" binding:"required,min=2,max=64"`
	Password    string `json:"password" binding:"required,min=6,max=128"`
	UserNo      string `json:"userNo" binding:"max=64"`
	NickName    string `json:"nickName" binding:"max=64"`
	Gender      string `json:"gender" binding:"max=16"`
	Mail        string `json:"mail" binding:"max=128"`
	Phone       string `json:"phone" binding:"max=32"`
	Note        string `json:"note" binding:"max=255"`
	ExpireTimes int    `json:"expireTimes"`
	Status      string `json:"status"`
}

// UpdateUserRequest defines the payload for updating user profile fields.
type UpdateUserRequest struct {
	Version     int64  `json:"version"`
	UserNo      string `json:"userNo" binding:"max=64"`
	NickName    string `json:"nickName" binding:"max=64"`
	Gender      string `json:"gender" binding:"max=16"`
	Mail        string `json:"mail" binding:"max=128"`
	Phone       string `json:"phone" binding:"max=32"`
	Note        string `json:"note" binding:"max=255"`
	ExpireTimes int    `json:"expireTimes"`
	Status      string `json:"status"`
}

// ResetPasswordRequest defines the payload for changing a user's password.
type ResetPasswordRequest struct {
	NewPassword string `json:"newPassword" binding:"required,min=6,max=128"`
}

// UpdateStatusRequest defines the payload for enabling or disabling a user.
type UpdateStatusRequest struct {
	Status string `json:"status" binding:"required,oneof=enabled disabled"`
}
