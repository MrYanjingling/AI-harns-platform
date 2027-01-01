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
	// UploadCategoryFile stores file library uploads under the files directory.
	UploadCategoryFile UploadCategory = "file"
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
	case UploadCategoryFile, UploadCategoryResource:
		return storageDirFiles
	default:
		return storageDirFiles
	}
}

// ParseUploadCategory maps API upload type values to an UploadCategory.
func ParseUploadCategory(raw string) UploadCategory {
	switch strings.ToLower(strings.TrimSpace(raw)) {
	case string(UploadCategoryIcon):
		return UploadCategoryIcon
	case string(UploadCategoryImage):
		return UploadCategoryImage
	case string(UploadCategoryScene):
		return UploadCategoryScene
	case string(UploadCategoryFile):
		return UploadCategoryFile
	default:
		return UploadCategoryResource
	}
}
