package bundle

import (
	"archive/zip"
	"bytes"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"path"
	"strings"

	"harns-platform/pkg/twin/dataset"
	"harns-platform/pkg/twin/datasource"
)

const (
	// MaxBundleEntries caps the number of ZIP entries to prevent archive DoS.
	MaxBundleEntries = 4096
	// MaxSingleEntryBytes caps any single decompressed entry (256 MiB for large 3D GLB/IFC assets).
	MaxSingleEntryBytes = 256 << 20
	// MaxTotalBundleBytes caps the total decompressed size of a .twinpkg archive (1 GiB).
	MaxTotalBundleBytes = 1 << 30
)

// UnmarshalZip parses and cryptographically verifies an in-memory `.twinpkg` byte slice.
func UnmarshalZip(raw []byte) (*ParsedBundle, error) {
	return ReadZip(bytes.NewReader(raw), int64(len(raw)))
}

// ReadZip parses and verifies a `.twinpkg` ZIP stream, enforcing anti-ZipSlip path checks,
// decompression byte limits, and SHA256 integrity checks across all JSON and binary entries.
func ReadZip(r io.ReaderAt, size int64) (*ParsedBundle, error) {
	if size <= 0 {
		return nil, fmt.Errorf("empty .twinpkg archive")
	}
	zr, err := zip.NewReader(r, size)
	if err != nil {
		return nil, fmt.Errorf("invalid .twinpkg zip archive: %w", err)
	}
	if len(zr.File) > MaxBundleEntries {
		return nil, fmt.Errorf(".twinpkg contains too many entries (%d > %d)", len(zr.File), MaxBundleEntries)
	}

	entries := make(map[string][]byte, len(zr.File))
	var totalBytes int64

	for _, zf := range zr.File {
		if zf.FileInfo().IsDir() {
			continue
		}
		cleanName, ok := sanitizeArchiveEntryPath(zf.Name)
		if !ok {
			return nil, fmt.Errorf("illegal path in .twinpkg archive: %q", zf.Name)
		}
		if _, dup := entries[cleanName]; dup {
			return nil, fmt.Errorf("duplicate entry in .twinpkg archive: %q", cleanName)
		}

		rc, openErr := zf.Open()
		if openErr != nil {
			return nil, fmt.Errorf("open archive entry %s: %w", cleanName, openErr)
		}
		limited := io.LimitReader(rc, MaxSingleEntryBytes+1)
		data, readErr := io.ReadAll(limited)
		_ = rc.Close()
		if readErr != nil {
			return nil, fmt.Errorf("read archive entry %s: %w", cleanName, readErr)
		}
		if int64(len(data)) > MaxSingleEntryBytes {
			return nil, fmt.Errorf("archive entry %s exceeds max size (%d bytes)", cleanName, MaxSingleEntryBytes)
		}
		totalBytes += int64(len(data))
		if totalBytes > MaxTotalBundleBytes {
			return nil, fmt.Errorf(".twinpkg total uncompressed size exceeds %d bytes", MaxTotalBundleBytes)
		}
		entries[cleanName] = data
	}

	rawManifest, ok := entries["manifest.json"]
	if !ok {
		return nil, fmt.Errorf("missing manifest.json in .twinpkg")
	}
	var manifest Manifest
	if err := json.Unmarshal(rawManifest, &manifest); err != nil {
		return nil, fmt.Errorf("invalid manifest.json: %w", err)
	}
	if manifest.FormatVersion != FormatVersion {
		return nil, fmt.Errorf("unsupported .twinpkg formatVersion %q (expected %q)", manifest.FormatVersion, FormatVersion)
	}
	if strings.TrimSpace(manifest.EntrySceneID) == "" {
		return nil, fmt.Errorf("manifest.entrySceneId is required")
	}
	if len(manifest.Scenes) == 0 {
		return nil, fmt.Errorf("manifest.scenes cannot be empty")
	}

	// Verify every checksum listed in manifest.Checksums AND verify every non-manifest entry is covered.
	for entryPath, expected := range manifest.Checksums {
		payload, exists := entries[entryPath]
		if !exists {
			return nil, fmt.Errorf("missing archive entry %q declared in manifest checksums", entryPath)
		}
		actual := sha256Prefixed(payload)
		if !strings.EqualFold(actual, strings.TrimSpace(expected)) {
			return nil, fmt.Errorf("checksum mismatch for %q: expected %s, got %s", entryPath, expected, actual)
		}
	}
	for entryPath, payload := range entries {
		if entryPath == "manifest.json" {
			continue
		}
		if _, covered := manifest.Checksums[entryPath]; !covered {
			return nil, fmt.Errorf("unverified archive entry %q not listed in manifest checksums", entryPath)
		}
		if strings.HasPrefix(entryPath, "files/") {
			fileKey := strings.TrimPrefix(entryPath, "files/")
			if err := verifyContentAddressedFileKey(fileKey, payload); err != nil {
				return nil, err
			}
		}
	}

	// Parse scene units in manifest order.
	scenes := make([]*BundleSceneUnit, 0, len(manifest.Scenes))
	entryFound := false
	for _, sm := range manifest.Scenes {
		archivePath := sm.ArchivePath
		if archivePath == "" {
			archivePath = "scenes/" + sm.ID + ".json"
		}
		rawUnit, exists := entries[archivePath]
		if !exists {
			return nil, fmt.Errorf("missing scene archive entry %q", archivePath)
		}
		var unit BundleSceneUnit
		if err := json.Unmarshal(rawUnit, &unit); err != nil {
			return nil, fmt.Errorf("decode scene unit %s: %w", archivePath, err)
		}
		if strings.TrimSpace(unit.ID) == "" {
			return nil, fmt.Errorf("scene unit %s has empty id", archivePath)
		}
		if unit.ID == manifest.EntrySceneID {
			entryFound = true
		}
		scenes = append(scenes, &unit)
	}
	if !entryFound {
		return nil, fmt.Errorf("entrySceneId %q not present in bundle scenes", manifest.EntrySceneID)
	}

	var datasources []*datasource.Datasource
	if rawDS, exists := entries["datasources.json"]; exists {
		if err := json.Unmarshal(rawDS, &datasources); err != nil {
			return nil, fmt.Errorf("decode datasources.json: %w", err)
		}
	}
	var datasets []*dataset.Dataset
	if rawDT, exists := entries["datasets.json"]; exists {
		if err := json.Unmarshal(rawDT, &datasets); err != nil {
			return nil, fmt.Errorf("decode datasets.json: %w", err)
		}
	}

	filesMap := make(map[string][]byte)
	for entryPath, payload := range entries {
		if strings.HasPrefix(entryPath, "files/") {
			fileKey := strings.TrimPrefix(entryPath, "files/")
			filesMap[fileKey] = payload
		}
	}

	return &ParsedBundle{
		Manifest:    manifest,
		Scenes:      scenes,
		Datasources: datasources,
		Datasets:    datasets,
		Files:       filesMap,
	}, nil
}

func sanitizeArchiveEntryPath(raw string) (string, bool) {
	if raw == "" || strings.HasPrefix(raw, "/") || strings.HasPrefix(raw, "\\") || strings.Contains(raw, "\\") {
		return "", false
	}
	for _, seg := range strings.Split(raw, "/") {
		if seg == "" || seg == "." || seg == ".." {
			return "", false
		}
	}
	cleaned := path.Clean(raw)
	if cleaned != raw || strings.HasPrefix(cleaned, "../") || cleaned == ".." {
		return "", false
	}
	return cleaned, true
}

func sha256Prefixed(data []byte) string {
	sum := sha256.Sum256(data)
	return "sha256:" + hex.EncodeToString(sum[:])
}

func verifyContentAddressedFileKey(fileKey string, payload []byte) error {
	if strings.Contains(fileKey, "/") || strings.Contains(fileKey, "..") {
		return fmt.Errorf("invalid file key %q", fileKey)
	}
	sum := sha256.Sum256(payload)
	hexSum := hex.EncodeToString(sum[:])
	if !strings.HasPrefix(strings.ToLower(fileKey), hexSum) {
		return fmt.Errorf("file %q content SHA256 (%s) does not match filename", fileKey, hexSum)
	}
	ext := fileKey[len(hexSum):]
	if ext != "" && sanitizeExt(ext) != strings.ToLower(ext) {
		return fmt.Errorf("file %q has invalid extension %q", fileKey, ext)
	}
	return nil
}
