package resourcefile

import "testing"

func TestDetectFileType(t *testing.T) {
	cases := []struct {
		name     string
		fileName string
		mimeType string
		data     string
		want     string
	}{
		{name: "png", fileName: "a.png", want: FileTypeImage},
		{name: "svg", fileName: "a.svg", want: FileTypeSVG},
		{name: "mp4", fileName: "a.mp4", want: FileTypeVideo},
		{name: "mp3", fileName: "a.mp3", want: FileTypeAudio},
		{name: "pdf", fileName: "a.pdf", want: FileTypePDF},
		{name: "txt", fileName: "a.txt", want: FileTypeText},
		{name: "md", fileName: "a.md", want: FileTypeMarkdown},
		{name: "zip", fileName: "a.zip", want: FileTypeArchive},
		{name: "dwg", fileName: "a.dwg", want: FileTypeCAD},
		{name: "ifc", fileName: "a.ifc", want: FileTypeBIM},
		{name: "obj", fileName: "a.obj", want: FileTypeOBJ},
		{name: "fbx", fileName: "a.fbx", want: FileTypeFBX},
		{name: "glb", fileName: "a.glb", want: FileTypeGLTF},
		{name: "blend", fileName: "a.blend", want: FileTypeBlend},
		{name: "splat", fileName: "a.splat", want: FileTypeGaussian},
		{name: "geojson", fileName: "a.geojson", want: FileTypeGeoJSON},
		{name: "json", fileName: "a.json", data: `{"foo":"bar"}`, want: FileTypeJSON},
		{name: "json-geojson", fileName: "a.json", data: `{"type":"FeatureCollection","features":[]}`, want: FileTypeGeoJSON},
		{name: "mime-image", fileName: "noext", mimeType: "image/png", want: FileTypeImage},
		{name: "mime-svg", fileName: "noext", mimeType: "image/svg+xml", want: FileTypeSVG},
		{name: "unknown", fileName: "a.unknown", want: FileTypeOther},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			got := DetectFileType(tc.fileName, tc.mimeType, []byte(tc.data))
			if got != tc.want {
				t.Fatalf("DetectFileType(%q, %q) = %q, want %q", tc.fileName, tc.mimeType, got, tc.want)
			}
		})
	}
}

func TestNormalizeFilePath(t *testing.T) {
	if _, err := normalizeFilePath("files/a.pdf"); err != nil {
		t.Fatalf("valid path rejected: %v", err)
	}
	for _, raw := range []string{"", "images/a.png", "../files/a.pdf", "files/../a.pdf", "files/a\\b.pdf"} {
		if _, err := normalizeFilePath(raw); err == nil {
			t.Fatalf("invalid path %q accepted", raw)
		}
	}
}
