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
	ID          string
	Category    string
	Name        string
	Description string
	Content     []byte
	NodeCount   int
	CreatedBy   string
	UpdatedBy   string
	CreatedAt   time.Time
	UpdatedAt   time.Time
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
