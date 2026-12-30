package store

import (
	"encoding/json"
	"time"

	"harns-platform/pkg/twin/apis"
	"harns-platform/pkg/twin/bundle"
	"harns-platform/pkg/twin/datasource"
)

const (
	SceneStatusDisabled = 0
	SceneStatusEnabled  = 1

	AuthModePublic      = "public"
	AuthModeAccessToken = "accessToken"

	DepTypeScene      = "scene"
	DepTypeDatasource = "datasource"
	DepTypeDataset    = "dataset"
	DepTypeFile       = "file"
)

// RuntimeScene represents a row in `runtime_scene`.
type RuntimeScene struct {
	ID                    string                 `json:"id"`
	Category              string                 `json:"category"`
	Name                  string                 `json:"name"`
	Description           string                 `json:"description"`
	Mode                  string                 `json:"mode"`
	NodeCount             int                    `json:"nodeCount"`
	ReleaseVersion        string                 `json:"releaseVersion"`
	ReleaseNote           string                 `json:"releaseNote"`
	PackageID             string                 `json:"packageId"`
	ThumbnailURL          string                 `json:"thumbnailUrl"`
	SceneJSON             json.RawMessage        `json:"scene,omitempty"`
	ResourcesJSON         []json.RawMessage      `json:"resources,omitempty"`
	ReferencedSceneIDs    []string               `json:"referencedSceneIds"`
	AllowedDatasetIDs     []string               `json:"allowedDatasetIds"`
	AllowedControlTargets []bundle.ControlTarget `json:"allowedControlTargets"`
	Status                int                    `json:"status"`
	SourceUpdatedAt       time.Time              `json:"sourceUpdatedAt"`
	ImportedBy            string                 `json:"importedBy"`
	ImportedAt            time.Time              `json:"importedAt"`
}

// SceneListItem is returned in admin scene list APIs without heavy canvas JSON blobs.
type SceneListItem struct {
	ID                 string    `json:"id"`
	Category           string    `json:"category"`
	Name               string    `json:"name"`
	Description        string    `json:"description"`
	Mode               string    `json:"mode"`
	NodeCount          int       `json:"nodeCount"`
	ReleaseVersion     string    `json:"releaseVersion"`
	ReleaseNote        string    `json:"releaseNote"`
	PackageID          string    `json:"packageId"`
	ThumbnailURL       string    `json:"thumbnailUrl"`
	ReferencedSceneIDs []string  `json:"referencedSceneIds"`
	ReferencedByCount  int       `json:"referencedByCount"`
	LinkCount          int       `json:"linkCount"`
	DatasourceCount    int       `json:"datasourceCount"`
	Status             int       `json:"status"`
	SourceUpdatedAt    time.Time `json:"sourceUpdatedAt"`
	ImportedBy         string    `json:"importedBy"`
	ImportedAt         time.Time `json:"importedAt"`
}

// SceneListQuery filters admin `GET /api/v1/scenes`.
type SceneListQuery struct {
	apis.PageQuery
	Category string `form:"category"`
	Keyword  string `form:"keyword"`
	Status   string `form:"status"`
}

// SceneDependency represents a row in `runtime_scene_dep`.
type SceneDependency struct {
	SceneID string `json:"sceneId"`
	DepType string `json:"depType"`
	DepID   string `json:"depId"`
}

// PublishLink represents a row in `runtime_publish_link`.
type PublishLink struct {
	ID            string     `json:"id"`
	SceneID       string     `json:"sceneId"`
	Name          string     `json:"name"`
	PublishCode   string     `json:"publishCode"`
	AuthMode      string     `json:"authMode"`
	AccessToken   string     `json:"accessToken,omitempty"`
	IPWhitelist   string     `json:"ipWhitelist"`
	AllowControl  bool       `json:"allowControl"`
	ExpiresAt     *time.Time `json:"expiresAt"`
	Enabled       bool       `json:"enabled"`
	PolicyVersion int64      `json:"policyVersion"`
	VisitCount    int64      `json:"visitCount"`
	LastVisitAt   *time.Time `json:"lastVisitAt"`
	LastVisitIP   string     `json:"lastVisitIp"`
	CreatedBy     string     `json:"createdBy"`
	UpdatedBy     string     `json:"updatedBy"`
	CreatedAt     time.Time  `json:"createdAt"`
	UpdatedAt     time.Time  `json:"updatedAt"`
}

// RuntimeDatasource wraps a standard Datasource with runtime override metadata.
type RuntimeDatasource struct {
	Datasource      *datasource.Datasource `json:"datasource"`
	LocalOverride   bool                   `json:"localOverride"`
	SourceUpdatedAt *time.Time             `json:"sourceUpdatedAt,omitempty"`
}

// VisitDelta accumulates in-memory visit statistics before periodic DB flush.
type VisitDelta struct {
	LinkID      string
	CountDelta  int64
	LastVisitAt time.Time
	LastVisitIP string
}
