package resource

import (
	"encoding/json"
	"time"

	"harns-platform/pkg/twin/apis"
)

// Valid resource library kinds.
var validKinds = map[string]bool{
	"symbol":          true,
	"panel":           true,
	"model":           true,
	"composite-model": true,
	"special":         true,
	"component":       true,
	"image":           true,
	"plugin":          true,
	"theme":           true,
}

// Category represents a row in the `category` table.
type Category struct {
	ID          string `json:"id"`
	Name        string `json:"name"`
	Description string `json:"description"`
}

// CreateCategoryRequest is the JSON payload for POST /api/v1/categories.
type CreateCategoryRequest struct {
	Name        string `json:"name" binding:"required,min=1,max=128"`
	Description string `json:"description" binding:"max=2000"`
}

// UpdateCategoryRequest is the JSON payload for PUT /api/v1/categories/:id.
type UpdateCategoryRequest struct {
	Name        string `json:"name" binding:"required,min=1,max=128"`
	Description string `json:"description" binding:"max=2000"`
}

// Asset represents a row in the `resource_asset` table.
type Asset struct {
	ID               string    `json:"id"`
	Kind             string    `json:"kind"`
	Name             string    `json:"name"`
	CategoryID       string    `json:"categoryId,omitempty"`
	CategoryName     string    `json:"categoryName,omitempty"`
	Description      string    `json:"description"`
	Tags             []string  `json:"tags"`
	Fonts            []string  `json:"fonts"`
	CanvasMode       string    `json:"canvasMode"`
	DocFileID        string    `json:"docFileId,omitempty"`
	DocURL           string    `json:"docUrl,omitempty"`
	ThumbnailFileID  string    `json:"thumbnailFileId,omitempty"`
	ThumbnailURL     string    `json:"thumbnailUrl,omitempty"`
	ImageFilePath    string    `json:"imageFilePath,omitempty"`
	ImageURL         string    `json:"imageUrl,omitempty"`
	StateCount       int       `json:"stateCount"`
	DataBindingCount int       `json:"dataBindingCount"`
	AnimBindingCount int       `json:"animBindingCount"`
	CreatedBy        string    `json:"createdBy"`
	UpdatedBy        string    `json:"updatedBy"`
	CreatedAt        time.Time `json:"createdAt"`
	UpdatedAt        time.Time `json:"updatedAt"`
}

// AssetDetail wraps asset metadata together with its raw JSON document content.
type AssetDetail struct {
	Meta    *Asset          `json:"meta"`
	Content json.RawMessage `json:"content,omitempty"`
}

// AssetListQuery extends apis.PageQuery with resource library filters.
type CategoryListQuery struct {
	apis.PageQuery
	Keyword string `form:"keyword"`
}

type AssetListQuery struct {
	apis.PageQuery
	Kind       string `form:"kind"`
	CategoryID string `form:"categoryId"`
	CanvasMode string `form:"canvasMode"`
	Keyword    string `form:"keyword"`
}

// CreateAssetRequest is the JSON payload for POST /api/v1/resources.
type CreateAssetRequest struct {
	Kind          string   `json:"kind" binding:"required,max=32"`
	Name          string   `json:"name" binding:"required,min=1,max=128"`
	CategoryID    string   `json:"categoryId" binding:"max=64"`
	CategoryName  string   `json:"categoryName" binding:"max=64"`
	Description   string   `json:"description" binding:"max=2000"`
	Tags          []string `json:"tags"`
	Fonts         []string `json:"fonts"`
	CanvasMode    string   `json:"canvasMode" binding:"max=8"`
	ImageFilePath string   `json:"imageFilePath" binding:"max=512"`
}

// UpdateAssetRequest is the JSON payload for PUT /api/v1/resources/:id.
type UpdateAssetRequest struct {
	Name          string   `json:"name" binding:"required,min=1,max=128"`
	CategoryID    string   `json:"categoryId" binding:"max=64"`
	CategoryName  string   `json:"categoryName" binding:"max=64"`
	Description   string   `json:"description" binding:"max=2000"`
	Tags          []string `json:"tags"`
	Fonts         []string `json:"fonts"`
	CanvasMode    string   `json:"canvasMode" binding:"max=8"`
	ImageFilePath string   `json:"imageFilePath" binding:"max=512"`
}

// DuplicateAssetRequest is the optional JSON payload for POST /api/v1/resources/:id/duplicate.
type DuplicateAssetRequest struct {
	Name string `json:"name" binding:"max=128"`
}

// SaveAssetInput captures fields parsed from multipart PUT /api/v1/resources/:id/save.
type SaveAssetInput struct {
	Name             string
	CategoryID       *string
	Description      *string
	Tags             []string
	HasTags          bool
	Fonts            []string
	HasFonts         bool
	StateCount       *int
	DataBindingCount *int
	AnimBindingCount *int
	DocData          []byte
	IconData         []byte
}
