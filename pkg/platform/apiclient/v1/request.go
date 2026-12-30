package v1

import "harns-platform/pkg/apis"

type CreateClientReq struct {
	Name         string  `json:"name" binding:"required,max=128"`
	ClientID     string  `json:"clientId" binding:"omitempty,max=64"`
	ClientSecret string  `json:"clientSecret" binding:"omitempty,max=128"`
	ExpiresAt    *string `json:"expiresAt"`
	Status       string  `json:"status" binding:"omitempty,oneof=enabled disabled"`
	Remark       string  `json:"remark" binding:"omitempty,max=255"`
}

type UpdateClientReq struct {
	Name      *string `json:"name" binding:"omitempty,max=128"`
	ExpiresAt *string `json:"expiresAt"`
	Status    *string `json:"status" binding:"omitempty,oneof=enabled disabled"`
	Remark    *string `json:"remark" binding:"omitempty,max=255"`
}

type ClientQuery struct {
	apis.PageQuery
	Keyword string `json:"keyword" form:"keyword" binding:"omitempty,max=64"`
}
