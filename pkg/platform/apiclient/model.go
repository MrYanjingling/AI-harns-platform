package apiclient

import (
	"time"

	"harns-platform/pkg/apis"
)

const (
	StatusEnabled  = "enabled"
	StatusDisabled = "disabled"
)

type Client struct {
	apis.Meta
	Name         string     `json:"name"`
	ClientID     string     `json:"clientId"`
	ClientSecret string     `json:"clientSecret"`
	ExpiresAt    *time.Time `json:"expiresAt,omitempty"`
	Status       string     `json:"status"`
	Remark       string     `json:"remark"`
}
