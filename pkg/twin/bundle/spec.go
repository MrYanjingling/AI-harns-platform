package bundle

import (
	"encoding/json"
	"strings"
	"time"

	"harns-platform/pkg/twin/dataset"
	"harns-platform/pkg/twin/datasource"
)

const (
	// FormatVersion identifies the .twinpkg specification version.
	FormatVersion = "1.0"

	// StudioFilesPrefix is the internal object URL prefix emitted by Twin Studio.
	StudioFilesPrefix = "/api/v1/files/"
	// RuntimeFilesPrefix is the read-only content-addressed URL prefix served by harns-twin-runtime.
	RuntimeFilesPrefix = "/api/runtime/v1/files/"
)

// BuildOptions configures how a .twinpkg bundle is scanned and built from Twin Studio.
type BuildOptions struct {
	EntrySceneID         string
	IncludeRelatedScenes bool
	IncludeCredentials   bool
	ReleaseVersion       string
	ReleaseNote          string
	Operator             string
	Options              map[string]any
}

// Manifest is serialized as `manifest.json` at the root of a `.twinpkg` archive.
type Manifest struct {
	FormatVersion        string               `json:"formatVersion"`
	PackageID            string               `json:"packageId"`
	BuiltAt              time.Time            `json:"builtAt"`
	BuiltBy              string               `json:"builtBy"`
	ReleaseVersion       string               `json:"releaseVersion"`
	ReleaseNote          string               `json:"releaseNote,omitempty"`
	Options              map[string]any       `json:"options,omitempty"`
	CredentialsIncluded  bool                 `json:"credentialsIncluded"`
	IncludeRelatedScenes bool                 `json:"includeRelatedScenes"`
	EntrySceneID         string               `json:"entrySceneId"`
	Scenes               []ManifestSceneEntry `json:"scenes"`
	DatasourceIDs        []string             `json:"datasourceIds"`
	DatasetIDs           []string             `json:"datasetIds"`
	FileMappings         []FileMapping        `json:"fileMappings"`
	Checksums            map[string]string    `json:"checksums"`
}

// ManifestSceneEntry summarizes one flat scene unit stored under `scenes/<id>.json`.
type ManifestSceneEntry struct {
	ID          string    `json:"id"`
	Name        string    `json:"name"`
	Category    string    `json:"category"`
	Mode        string    `json:"mode"`
	NodeCount   int       `json:"nodeCount"`
	UpdatedAt   time.Time `json:"updatedAt"`
	ArchivePath string    `json:"archivePath"`
}

// BundleSceneUnit is stored at `scenes/<sceneId>.json` inside `.twinpkg`.
// Every scene (entry scene or BFS-collected related scene) is an independent,
// symmetric peer unit that is Upserted by ID into `runtime_scene`.
type BundleSceneUnit struct {
	ID                    string            `json:"id"`
	Name                  string            `json:"name"`
	Description           string            `json:"description"`
	Category              string            `json:"category"`
	Mode                  string            `json:"mode"`
	ThumbnailURL          string            `json:"thumbnailUrl,omitempty"`
	NodeCount             int               `json:"nodeCount"`
	UpdatedAt             time.Time         `json:"updatedAt"`
	Scene                 json.RawMessage   `json:"scene"`
	Resources             []json.RawMessage `json:"resources"`
	ReferencedSceneIDs    []string          `json:"referencedSceneIds"`
	AllowedDatasetIDs     []string          `json:"allowedDatasetIds"`
	AllowedControlTargets []ControlTarget   `json:"allowedControlTargets"`
	FileKeys              []string          `json:"fileKeys"`
}

// ControlTarget whitelists reverse-control operations permitted for a scene.
type ControlTarget struct {
	DatasetID         string   `json:"datasetId"`
	Transport         string   `json:"transport"`
	Variables         []string `json:"variables,omitempty"`
	AllowAllVariables bool     `json:"allowAllVariables,omitempty"`
}

// AllowsVariable reports whether varName is authorized under this ControlTarget.
func (c ControlTarget) AllowsVariable(varName string) bool {
	if c.AllowAllVariables {
		return true
	}
	target := strings.TrimSpace(strings.TrimPrefix(strings.TrimSpace(varName), "point@"))
	if target == "" {
		return false
	}
	for _, v := range c.Variables {
		if strings.TrimSpace(v) == target {
			return true
		}
	}
	return false
}

// FileMapping records how an original Twin Studio file URL maps to a content-addressed runtime file.
type FileMapping struct {
	OriginalURL string `json:"originalUrl"`
	ArchivePath string `json:"archivePath"`
	FileKey     string `json:"fileKey"`
	SHA256      string `json:"sha256"`
	Ext         string `json:"ext"`
	Size        int64  `json:"size"`
}

// BuiltBundle holds an in-memory `.twinpkg` ready to be written as a ZIP archive
// or inspected after reading/verifying an uploaded `.twinpkg`.
type BuiltBundle struct {
	Manifest    Manifest
	Scenes      []*BundleSceneUnit
	Datasources []*datasource.Datasource
	Datasets    []*dataset.Dataset
	// Files maps fileKey (`<sha256><ext>`) to raw file bytes.
	Files map[string][]byte
}

// ParsedBundle aliases BuiltBundle for clarity on the reader/importer side.
type ParsedBundle = BuiltBundle

// PreviewSummary is returned by Studio's publish-preview endpoint so the user
// can see related scenes and dependencies before exporting or pushing.
type PreviewSummary struct {
	EntryScene    ManifestSceneEntry   `json:"entryScene"`
	RelatedScenes []ManifestSceneEntry `json:"relatedScenes"`
	DatasourceIDs []string             `json:"datasourceIds"`
	Datasources   []PreviewDatasource  `json:"datasources"`
	DatasetCount  int                  `json:"datasetCount"`
	ResourceCount int                  `json:"resourceCount"`
}

// PreviewDatasource is a safe, credential-free datasource summary for UI preview.
type PreviewDatasource struct {
	ID   string `json:"id"`
	Name string `json:"name"`
	Type string `json:"type"`
}
