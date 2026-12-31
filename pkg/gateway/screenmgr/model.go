package screenmgr

import (
	"time"

	"harns-platform/pkg/apis"
)

const (
	maxNameLength = 128
	maxURLLength  = 2048
)

// Screen represents one external runtime screen shown under Gateway navigation.
type Screen struct {
	ID          string    `json:"id"`
	NameZh      string    `json:"nameZh"`
	NameEn      string    `json:"nameEn"`
	URL         string    `json:"url"`
	CreatedTime time.Time `json:"createdTime"`
	UpdatedTime time.Time `json:"updatedTime"`
}

// Settings stores the singleton screen feature switch.
type Settings struct {
	Enabled     bool      `json:"enabled"`
	UpdatedTime time.Time `json:"updatedTime"`
}

// PublicScreen is the minimal screen data exposed to the unauthenticated display page.
type PublicScreen struct {
	ID     string `json:"id"`
	NameZh string `json:"nameZh"`
	NameEn string `json:"nameEn"`
	URL    string `json:"url"`
}

// ListQuery filters GET /api/v1/screens.
type ListQuery struct {
	apis.PageQuery
	Keyword string `form:"keyword"`
}

type SaveRequest struct {
	NameZh string `json:"nameZh"`
	NameEn string `json:"nameEn"`
	URL    string `json:"url"`
}

type UpdateSettingsRequest struct {
	Enabled bool `json:"enabled"`
}
