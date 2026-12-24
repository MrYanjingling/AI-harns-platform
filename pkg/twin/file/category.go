package file

import "strings"

// UploadCategory is the API enum used to classify uploaded files.
type UploadCategory string

const (
	// UploadCategoryIcon stores icons under the symbols directory.
	UploadCategoryIcon UploadCategory = "icon"
	// UploadCategoryImage stores images under the images directory.
	UploadCategoryImage UploadCategory = "image"
	// UploadCategoryResource stores generic resource files under the files directory.
	UploadCategoryResource UploadCategory = "resource"
	// UploadCategoryScene stores scene resources under the scenes directory.
	UploadCategoryScene UploadCategory = "scene"
)

const (
	storageDirSymbols = "symbols"
	storageDirImages  = "images"
	storageDirFiles   = "files"
	storageDirScenes  = "scenes"
)

// Dir returns the storage directory for the upload category.
func (c UploadCategory) Dir() string {
	switch c {
	case UploadCategoryIcon:
		return storageDirSymbols
	case UploadCategoryImage:
		return storageDirImages
	case UploadCategoryScene:
		return storageDirScenes
	default:
		return storageDirFiles
	}
}

// ParseUploadCategory maps API and legacy upload type values to an UploadCategory.
func ParseUploadCategory(raw string) UploadCategory {
	switch strings.ToLower(strings.TrimSpace(raw)) {
	case string(UploadCategoryIcon), "symbol", "symbols":
		return UploadCategoryIcon
	case string(UploadCategoryImage), "images", "texture", "textures":
		return UploadCategoryImage
	case string(UploadCategoryScene), "scenes":
		return UploadCategoryScene
	case string(UploadCategoryResource), "resources", "file", "files", "asset", "assets", "model", "models":
		return UploadCategoryResource
	default:
		return UploadCategoryResource
	}
}
