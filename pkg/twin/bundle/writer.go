package bundle

import (
	"archive/zip"
	"bytes"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"sort"

	"harns-platform/pkg/twin/dataset"
	"harns-platform/pkg/twin/datasource"
)

// MarshalZip serializes a BuiltBundle into an in-memory `.twinpkg` ZIP byte slice.
func MarshalZip(b *BuiltBundle) ([]byte, error) {
	var buf bytes.Buffer
	if err := WriteZip(&buf, b); err != nil {
		return nil, err
	}
	return buf.Bytes(), nil
}

// WriteZip writes a BuiltBundle into w as a deterministic `.twinpkg` ZIP stream,
// populating `manifest.json` SHA256 checksums for all JSON payloads and static files.
func WriteZip(w io.Writer, b *BuiltBundle) error {
	if b == nil {
		return fmt.Errorf("bundle is nil")
	}
	if b.Manifest.EntrySceneID == "" {
		return fmt.Errorf("bundle manifest entrySceneId is empty")
	}

	zw := zip.NewWriter(w)
	checksums := make(map[string]string)

	writeEntry := func(archivePath string, payload []byte) error {
		sum := sha256.Sum256(payload)
		checksums[archivePath] = "sha256:" + hex.EncodeToString(sum[:])
		fw, err := zw.Create(archivePath)
		if err != nil {
			return fmt.Errorf("create zip entry %s: %w", archivePath, err)
		}
		if _, err := fw.Write(payload); err != nil {
			return fmt.Errorf("write zip entry %s: %w", archivePath, err)
		}
		return nil
	}

	// 1. Write `scenes/<sceneId>.json` units in deterministic order.
	for _, unit := range b.Scenes {
		if unit == nil || unit.ID == "" {
			continue
		}
		rawUnit, err := json.MarshalIndent(unit, "", "  ")
		if err != nil {
			_ = zw.Close()
			return fmt.Errorf("marshal scene unit %s: %w", unit.ID, err)
		}
		if err := writeEntry("scenes/"+unit.ID+".json", rawUnit); err != nil {
			_ = zw.Close()
			return err
		}
	}

	// 2. Write `datasources.json`.
	dsList := b.Datasources
	if dsList == nil {
		dsList = []*datasource.Datasource{}
	}
	rawDatasources, err := json.MarshalIndent(dsList, "", "  ")
	if err != nil {
		_ = zw.Close()
		return fmt.Errorf("marshal datasources.json: %w", err)
	}
	if err := writeEntry("datasources.json", rawDatasources); err != nil {
		_ = zw.Close()
		return err
	}

	// 3. Write `datasets.json`.
	dtList := b.Datasets
	if dtList == nil {
		dtList = []*dataset.Dataset{}
	}
	rawDatasets, err := json.MarshalIndent(dtList, "", "  ")
	if err != nil {
		_ = zw.Close()
		return fmt.Errorf("marshal datasets.json: %w", err)
	}
	if err := writeEntry("datasets.json", rawDatasets); err != nil {
		_ = zw.Close()
		return err
	}

	// 4. Write `files/<sha256><ext>` in sorted order.
	fileKeys := make([]string, 0, len(b.Files))
	for k := range b.Files {
		fileKeys = append(fileKeys, k)
	}
	sort.Strings(fileKeys)
	for _, fk := range fileKeys {
		if err := writeEntry("files/"+fk, b.Files[fk]); err != nil {
			_ = zw.Close()
			return err
		}
	}

	// 5. Finalize `manifest.json` with computed SHA256 checksums.
	manifestCopy := b.Manifest
	if manifestCopy.FormatVersion == "" {
		manifestCopy.FormatVersion = FormatVersion
	}
	manifestCopy.Checksums = checksums
	b.Manifest.Checksums = checksums

	rawManifest, err := json.MarshalIndent(manifestCopy, "", "  ")
	if err != nil {
		_ = zw.Close()
		return fmt.Errorf("marshal manifest.json: %w", err)
	}
	fw, err := zw.Create("manifest.json")
	if err != nil {
		_ = zw.Close()
		return fmt.Errorf("create manifest.json: %w", err)
	}
	if _, err := fw.Write(rawManifest); err != nil {
		_ = zw.Close()
		return fmt.Errorf("write manifest.json: %w", err)
	}

	return zw.Close()
}
