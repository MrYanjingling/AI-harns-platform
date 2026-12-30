package v1

import "time"

type ClientVo struct {
	ID           string     `json:"id"`
	Version      int64      `json:"version"`
	Name         string     `json:"name"`
	ClientID     string     `json:"clientId"`
	ClientSecret string     `json:"clientSecret"`
	ExpiresAt    *time.Time `json:"expiresAt"`
	Status       string     `json:"status"`
	Remark       string     `json:"remark"`
	CreatedUser  string     `json:"createdUser"`
	UpdatedUser  string     `json:"updatedUser"`
	CreatedTime  time.Time  `json:"createdTime"`
	UpdatedTime  time.Time  `json:"updatedTime"`
}

type ProfileVo struct {
	ClientID  string     `json:"clientId"`
	Name      string     `json:"name"`
	ExpiresAt *time.Time `json:"expiresAt"`
}
