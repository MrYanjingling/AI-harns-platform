package publishnode

import (
	"context"
	"time"

	"harns-platform/pkg/twin/apis"
)

const (
	StatusEnabled  = "enabled"
	StatusDisabled = "disabled"
)

const (
	ConnectStatusUnknown = 0
	ConnectStatusOK      = 1
	ConnectStatusFailed  = 2
)

// Node is one Twin Runtime publish target persisted in `publish_node`.
type Node struct {
	ID                string     `json:"id"`
	Name              string     `json:"name"`
	Endpoint          string     `json:"endpoint"`
	RuntimeID         string     `json:"runtimeId"`
	Secret            string     `json:"secret"`
	Status            string     `json:"status"`
	Remark            string     `json:"remark"`
	LastConnectStatus int        `json:"lastConnectStatus"`
	LastConnectTime   *time.Time `json:"lastConnectTime,omitempty"`
	CreatedUser       string     `json:"createdUser"`
	UpdatedUser       string     `json:"updatedUser"`
	CreatedTime       time.Time  `json:"createdTime"`
	UpdatedTime       time.Time  `json:"updatedTime"`
}

// ListQuery supports both paged and full-list queries.
type ListQuery struct {
	apis.PageQuery
	Keyword string `json:"keyword" form:"keyword"`
	Status  string `json:"status" form:"status" binding:"omitempty,oneof=enabled disabled"`
}

type CreateRequest struct {
	Name      string `json:"name" binding:"required,max=128"`
	Endpoint  string `json:"endpoint" binding:"required,max=255"`
	RuntimeID string `json:"runtimeId" binding:"required,max=64"`
	Secret    string `json:"secret" binding:"required,max=256"`
	Status    string `json:"status" binding:"omitempty,oneof=enabled disabled"`
	Remark    string `json:"remark" binding:"omitempty,max=255"`
}

type UpdateRequest struct {
	Name      *string `json:"name" binding:"omitempty,max=128"`
	Endpoint  *string `json:"endpoint" binding:"omitempty,max=255"`
	RuntimeID *string `json:"runtimeId" binding:"omitempty,max=64"`
	Secret    *string `json:"secret" binding:"omitempty,max=256"`
	Status    *string `json:"status" binding:"omitempty,oneof=enabled disabled"`
	Remark    *string `json:"remark" binding:"omitempty,max=255"`
}

type UpdateStatusRequest struct {
	Status string `json:"status" binding:"required,oneof=enabled disabled"`
}

type Store interface {
	List(ctx context.Context, q ListQuery) ([]*Node, int64, error)
	GetByID(ctx context.Context, id string) (*Node, error)
	Create(ctx context.Context, n *Node) error
	Update(ctx context.Context, n *Node) error
	UpdateStatus(ctx context.Context, id, status, operator string, at time.Time) error
	UpdateConnectStatus(ctx context.Context, id string, status int, at time.Time) error
	Delete(ctx context.Context, id string) error
}
