package scene

import (
	"time"

	"harns-platform/pkg/twin/apis"
)

// Valid scene categories. All categories share one table and one SceneDocument
// schema, differentiated by category and filtered/indexed in MySQL.
var validCategories = map[string]bool{
	"dashboard": true,
	"scada":     true,
	"scene3d":   true,
}

// Scene represents one row in the `scene` table.
type Scene struct {
	ID           string
	Category     string
	Name         string
	Description  string
	Mode         string
	Content      []byte
	NodeCount    int
	Version      string
	ThumbnailURL string
	CreatedBy    string
	UpdatedBy    string
	CreatedAt    time.Time
	UpdatedAt    time.Time
}

// SceneSummary is the slim scene list item returned by paginated list APIs.
type SceneSummary struct {
	ID            string    `json:"id"`
	Version       string    `json:"version"`
	SceneCategory string    `json:"sceneCategory"`
	Name          string    `json:"name"`
	Description   string    `json:"description"`
	Mode          string    `json:"mode"`
	ThumbnailURL  string    `json:"thumbnailUrl"`
	CreatedBy     string    `json:"createdBy"`
	UpdatedBy     string    `json:"updatedBy"`
	CreatedAt     time.Time `json:"createdAt"`
	UpdatedAt     time.Time `json:"updatedAt"`
}

// SceneListQuery is the query DTO for GET /api/v1/scenes.
type SceneListQuery struct {
	apis.PageQuery
	Category string `form:"category"`
	Keyword  string `form:"keyword"`
}

// CreateSceneRequest is the optional JSON payload for POST /api/v1/scenes/:id/duplicate.
type DuplicateSceneRequest struct {
	Name string `json:"name"`
}
