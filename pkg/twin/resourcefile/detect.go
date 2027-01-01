package resourcefile

import (
	"encoding/json"
	"path"
	"strings"
)

var extFileTypes = map[string]string{
	".png":      FileTypeImage,
	".jpg":      FileTypeImage,
	".jpeg":     FileTypeImage,
	".gif":      FileTypeImage,
	".webp":     FileTypeImage,
	".bmp":      FileTypeImage,
	".ico":      FileTypeImage,
	".tif":      FileTypeImage,
	".tiff":     FileTypeImage,
	".svg":      FileTypeSVG,
	".mp4":      FileTypeVideo,
	".webm":     FileTypeVideo,
	".mov":      FileTypeVideo,
	".flv":      FileTypeVideo,
	".avi":      FileTypeVideo,
	".mkv":      FileTypeVideo,
	".m4v":      FileTypeVideo,
	".mp3":      FileTypeAudio,
	".wav":      FileTypeAudio,
	".ogg":      FileTypeAudio,
	".flac":     FileTypeAudio,
	".aac":      FileTypeAudio,
	".m4a":      FileTypeAudio,
	".pdf":      FileTypePDF,
	".txt":      FileTypeText,
	".log":      FileTypeText,
	".csv":      FileTypeText,
	".ini":      FileTypeText,
	".conf":     FileTypeText,
	".yaml":     FileTypeText,
	".yml":      FileTypeText,
	".xml":      FileTypeText,
	".md":       FileTypeMarkdown,
	".markdown": FileTypeMarkdown,
	".zip":      FileTypeArchive,
	".rar":      FileTypeArchive,
	".7z":       FileTypeArchive,
	".tar":      FileTypeArchive,
	".gz":       FileTypeArchive,
	".bz2":      FileTypeArchive,
	".xz":       FileTypeArchive,
	".dwg":      FileTypeCAD,
	".dxf":      FileTypeCAD,
	".ifc":      FileTypeBIM,
	".rvt":      FileTypeBIM,
	".obj":      FileTypeOBJ,
	".mtl":      FileTypeOBJ,
	".fbx":      FileTypeFBX,
	".gltf":     FileTypeGLTF,
	".glb":      FileTypeGLTF,
	".blend":    FileTypeBlend,
	".ply":      FileTypeGaussian,
	".splat":    FileTypeGaussian,
	".ksplat":   FileTypeGaussian,
	".spz":      FileTypeGaussian,
	".geojson":  FileTypeGeoJSON,
	".json":     FileTypeJSON,
}

// NormalizeFileType trims and lowercases a file type value.
func NormalizeFileType(raw string) string {
	return strings.ToLower(strings.TrimSpace(raw))
}

// IsValidFileType reports whether raw is a supported file type code.
func IsValidFileType(raw string) bool {
	return validFileTypes[NormalizeFileType(raw)]
}

// NormalizePostfix returns a lowercase extension without the leading dot.
func NormalizePostfix(raw string) string {
	value := strings.ToLower(strings.TrimSpace(raw))
	value = strings.TrimPrefix(value, ".")
	if len(value) > 32 {
		value = value[:32]
	}
	return value
}

// DetectFileType maps a filename/MIME type (and optional content sample) to a file type code.
func DetectFileType(fileName, mimeType string, data []byte) string {
	ext := strings.ToLower(path.Ext(strings.TrimSpace(fileName)))
	if ft, ok := extFileTypes[ext]; ok {
		if ft == FileTypeJSON && isGeoJSON(data, mimeType) {
			return FileTypeGeoJSON
		}
		if ft == FileTypeJSON && strings.Contains(strings.ToLower(mimeType), "geo+json") {
			return FileTypeGeoJSON
		}
		return ft
	}

	mt := strings.ToLower(strings.TrimSpace(mimeType))
	if idx := strings.IndexByte(mt, ';'); idx >= 0 {
		mt = strings.TrimSpace(mt[:idx])
	}
	switch {
	case mt == "image/svg+xml":
		return FileTypeSVG
	case strings.HasPrefix(mt, "image/"):
		return FileTypeImage
	case strings.HasPrefix(mt, "video/"):
		return FileTypeVideo
	case strings.HasPrefix(mt, "audio/"):
		return FileTypeAudio
	case mt == "application/pdf":
		return FileTypePDF
	case mt == "text/markdown":
		return FileTypeMarkdown
	case strings.HasPrefix(mt, "text/"):
		return FileTypeText
	case mt == "application/zip", mt == "application/x-zip-compressed", mt == "application/x-rar-compressed", mt == "application/x-7z-compressed", mt == "application/gzip", mt == "application/x-tar":
		return FileTypeArchive
	case mt == "model/gltf+json", mt == "model/gltf-binary":
		return FileTypeGLTF
	case mt == "application/geo+json":
		return FileTypeGeoJSON
	case mt == "application/json":
		if isGeoJSON(data, mimeType) {
			return FileTypeGeoJSON
		}
		return FileTypeJSON
	}

	return FileTypeOther
}

func isGeoJSON(data []byte, mimeType string) bool {
	if strings.Contains(strings.ToLower(mimeType), "geo+json") {
		return true
	}
	if len(data) == 0 {
		return false
	}
	var payload struct {
		Type string `json:"type"`
	}
	if err := json.Unmarshal(data, &payload); err != nil {
		return false
	}
	switch payload.Type {
	case "FeatureCollection", "Feature", "Point", "MultiPoint", "LineString", "MultiLineString", "Polygon", "MultiPolygon", "GeometryCollection":
		return true
	default:
		return false
	}
}
