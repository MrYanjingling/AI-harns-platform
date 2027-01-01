package resourcefile

import (
	"time"

	"harns-platform/pkg/twin/apis"
)

// File types supported by the file library.
const (
	FileTypeImage    = "image"
	FileTypeVideo    = "video"
	FileTypeAudio    = "audio"
	FileTypeSVG      = "svg"
	FileTypePDF      = "pdf"
	FileTypeText     = "text"
	FileTypeMarkdown = "markdown"
	FileTypeArchive  = "archive"
	FileTypeCAD      = "cad"
	FileTypeBIM      = "bim"
	FileTypeOBJ      = "obj"
	FileTypeFBX      = "fbx"
	FileTypeGLTF     = "gltf"
	FileTypeBlend    = "blend"
	FileTypeGaussian = "gaussian"
	FileTypeGeoJSON  = "geojson"
	FileTypeJSON     = "json"
	FileTypeOther    = "other"
)

var validFileTypes = map[string]bool{
	FileTypeImage:    true,
	FileTypeVideo:    true,
	FileTypeAudio:    true,
	FileTypeSVG:      true,
	FileTypePDF:      true,
	FileTypeText:     true,
	FileTypeMarkdown: true,
	FileTypeArchive:  true,
	FileTypeCAD:      true,
	FileTypeBIM:      true,
	FileTypeOBJ:      true,
	FileTypeFBX:      true,
	FileTypeGLTF:     true,
	FileTypeBlend:    true,
	FileTypeGaussian: true,
	FileTypeGeoJSON:  true,
	FileTypeJSON:     true,
	FileTypeOther:    true,
}

// FileAsset represents a row in the `resource_file` table.
type FileAsset struct {
	ID          string    `json:"id"`
	Name        string    `json:"name"`
	Description string    `json:"description"`
	FileName    string    `json:"fileName"`
	FilePath    string    `json:"filePath"`
	FileURL     string    `json:"fileUrl,omitempty"`
	FileSize    int64     `json:"fileSize"`
	FileType    string    `json:"fileType"`
	Postfix     string    `json:"postfix"`
	MimeType    string    `json:"mimeType"`
	CreatedBy   string    `json:"createdBy"`
	UpdatedBy   string    `json:"updatedBy"`
	CreatedAt   time.Time `json:"createdAt"`
	UpdatedAt   time.Time `json:"updatedAt"`
}

// FileListQuery extends apis.PageQuery with file library filters.
type FileListQuery struct {
	apis.PageQuery
	Keyword  string `form:"keyword"`
	FileType string `form:"fileType"`
}

// CreateFileRequest is the JSON payload for POST /api/v1/file-library.
type CreateFileRequest struct {
	Name        string `json:"name" binding:"max=255"`
	Description string `json:"description" binding:"max=2000"`
	FileName    string `json:"fileName" binding:"required,max=255"`
	FilePath    string `json:"filePath" binding:"required,max=512"`
	FileSize    int64  `json:"fileSize" binding:"min=0"`
	FileType    string `json:"fileType" binding:"max=32"`
	Postfix     string `json:"postfix" binding:"max=32"`
	MimeType    string `json:"mimeType" binding:"max=128"`
}

// UpdateFileRequest is the JSON payload for PUT /api/v1/file-library/:id.
type UpdateFileRequest struct {
	Name        string `json:"name" binding:"required,max=255"`
	Description string `json:"description" binding:"max=2000"`
	FileType    string `json:"fileType" binding:"max=32"`
}

// BatchDeleteFilesRequest is the payload for POST /api/v1/file-library/batch-delete.
type BatchDeleteFilesRequest struct {
	FileIDs []string `json:"fileIds"`
}

// BatchDeleteFileFailure describes a single failed deletion in a batch request.
type BatchDeleteFileFailure struct {
	FileID  string `json:"fileId"`
	Message string `json:"message"`
}

// BatchDeleteFilesResponse is returned by POST /api/v1/file-library/batch-delete.
type BatchDeleteFilesResponse struct {
	SucceededIDs []string                 `json:"succeededIds"`
	Failed       []BatchDeleteFileFailure `json:"failed"`
}
