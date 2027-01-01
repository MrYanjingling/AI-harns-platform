package bundle

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/url"
	"path"
	"path/filepath"
	"sort"
	"strings"
	"time"

	"harns-platform/pkg/twin/apis"
	"harns-platform/pkg/twin/dataset"
	"harns-platform/pkg/twin/datasource"
	"harns-platform/pkg/twin/file"
	"harns-platform/pkg/twin/logging"
	"harns-platform/pkg/twin/resource"
	"harns-platform/pkg/twin/scene"
)

// SceneSource abstracts scene retrieval for bundle scanning.
type SceneSource interface {
	GetRecord(ctx context.Context, id string) (*scene.Scene, json.RawMessage, error)
	List(ctx context.Context, q scene.SceneListQuery) (*apis.PageResult[*scene.SceneSummary], error)
}

// ResourceSource abstracts custom resource asset retrieval for bundle scanning.
type ResourceSource interface {
	GetAssetDetail(ctx context.Context, id string) (*resource.AssetDetail, error)
	ListAssets(ctx context.Context, q resource.AssetListQuery) (*apis.PageResult[*resource.Asset], error)
}

// DatasetSource abstracts dataset retrieval for bundle scanning.
type DatasetSource interface {
	GetByID(ctx context.Context, id string) (*dataset.Dataset, error)
	List(ctx context.Context, q dataset.ListQuery) (apis.PageResult[*dataset.Dataset], error)
}

// DatasourceSource abstracts datasource retrieval for bundle scanning.
type DatasourceSource interface {
	GetByID(ctx context.Context, id string) (*datasource.Datasource, error)
}

// FileSource abstracts binary file reads (implemented by file.ObjectStore).
type FileSource interface {
	Get(ctx context.Context, objectKey string) (io.ReadCloser, string, int64, error)
}

// Scanner resolves transitive scene, resource, dataset, datasource, and static file
// dependencies from Twin Studio and builds flat `.twinpkg` bundles.
type Scanner struct {
	scenes      SceneSource
	resources   ResourceSource
	datasets    DatasetSource
	datasources DatasourceSource
	files       FileSource
}

func NewScanner(
	scenes SceneSource,
	resources ResourceSource,
	datasets DatasetSource,
	datasources DatasourceSource,
	files FileSource,
) *Scanner {
	return &Scanner{
		scenes:      scenes,
		resources:   resources,
		datasets:    datasets,
		datasources: datasources,
		files:       files,
	}
}

type lookupTables struct {
	sceneIDByRef   map[string]string
	assetIDByRef   map[string]string
	datasetIDByRef map[string]string
}

func (s *Scanner) buildLookups(ctx context.Context) lookupTables {
	lt := lookupTables{
		sceneIDByRef:   make(map[string]string),
		assetIDByRef:   make(map[string]string),
		datasetIDByRef: make(map[string]string),
	}
	if s.scenes != nil {
		if page, err := s.scenes.List(ctx, scene.SceneListQuery{}); err == nil && page != nil {
			for _, item := range page.List {
				if item == nil {
					continue
				}
				lt.sceneIDByRef[item.ID] = item.ID
				if name := strings.TrimSpace(item.Name); name != "" {
					if _, exists := lt.sceneIDByRef[name]; !exists {
						lt.sceneIDByRef[name] = item.ID
					}
				}
			}
		}
	}
	if s.resources != nil {
		if page, err := s.resources.ListAssets(ctx, resource.AssetListQuery{}); err == nil && page != nil {
			for _, item := range page.List {
				if item == nil {
					continue
				}
				lt.assetIDByRef[item.ID] = item.ID
				if name := strings.TrimSpace(item.Name); name != "" {
					if _, exists := lt.assetIDByRef[name]; !exists {
						lt.assetIDByRef[name] = item.ID
					}
					lt.assetIDByRef[item.Kind+":"+name] = item.ID
				}
			}
		}
	}
	if s.datasets != nil {
		if page, err := s.datasets.List(ctx, dataset.ListQuery{}); err == nil {
			for _, item := range page.List {
				if item == nil {
					continue
				}
				lt.datasetIDByRef[item.ID] = item.ID
				if name := strings.TrimSpace(item.Name); name != "" {
					if _, exists := lt.datasetIDByRef[name]; !exists {
						lt.datasetIDByRef[name] = item.ID
					}
				}
			}
		}
	}
	return lt
}

// Preview inspects dependencies of entrySceneID (always scanning reachable related scenes
// so the publish dialog can display them) without reading binary files.
func (s *Scanner) Preview(ctx context.Context, entrySceneID string) (*PreviewSummary, error) {
	defer logging.Trace("bundle.Preview", "entrySceneId", entrySceneID)()
	built, err := s.scanInternal(ctx, BuildOptions{
		EntrySceneID:       entrySceneID,
		IncludeCredentials: false,
	}, false)
	if err != nil {
		return nil, err
	}
	summary := &PreviewSummary{
		DatasourceIDs: built.Manifest.DatasourceIDs,
		Datasources:   make([]PreviewDatasource, 0, len(built.Datasources)),
		DatasetCount:  len(built.Datasets),
		RelatedScenes: make([]ManifestSceneEntry, 0),
	}
	assetSeen := make(map[string]struct{})
	for _, entry := range built.Manifest.Scenes {
		if entry.ID == built.Manifest.EntrySceneID {
			summary.EntryScene = entry
		} else {
			summary.RelatedScenes = append(summary.RelatedScenes, entry)
		}
	}
	for _, unit := range built.Scenes {
		for _, rawRes := range unit.Resources {
			var idHolder struct {
				ID string `json:"id"`
			}
			if json.Unmarshal(rawRes, &idHolder) == nil && idHolder.ID != "" {
				assetSeen[idHolder.ID] = struct{}{}
			}
		}
	}
	summary.ResourceCount = len(assetSeen)
	for _, ds := range built.Datasources {
		summary.Datasources = append(summary.Datasources, PreviewDatasource{
			ID:   ds.ID,
			Name: ds.Name,
			Type: ds.Type,
		})
	}
	return summary, nil
}

// Build scans the entry scene (and optionally all reachable related scenes via cycle-safe BFS)
// and produces a complete BuiltBundle ready to be serialized as `.twinpkg`.
func (s *Scanner) Build(ctx context.Context, opts BuildOptions) (*BuiltBundle, error) {
	defer logging.Trace("bundle.Build",
		"entrySceneId", opts.EntrySceneID,
		"includeCredentials", opts.IncludeCredentials,
	)()
	return s.scanInternal(ctx, opts, true)
}

func (s *Scanner) scanInternal(ctx context.Context, opts BuildOptions, collectFiles bool) (*BuiltBundle, error) {
	entryID := strings.TrimSpace(opts.EntrySceneID)
	if entryID == "" {
		return nil, fmt.Errorf("entrySceneId is required")
	}
	if s.scenes == nil {
		return nil, fmt.Errorf("scene source is not configured")
	}

	lt := s.buildLookups(ctx)

	filesData := make(map[string][]byte)
	fileMappingsByOrig := make(map[string]FileMapping)

	rewriteFileURL := func(rawURL string, sceneFileKeys map[string]struct{}) string {
		objectKey, canonicalOrig, ok := parseStudioFileObjectKey(rawURL)
		if !ok {
			return rawURL
		}
		if existing, found := fileMappingsByOrig[canonicalOrig]; found {
			sceneFileKeys[existing.FileKey] = struct{}{}
			return RuntimeFilesPrefix + existing.FileKey
		}
		if !collectFiles || s.files == nil {
			return rawURL
		}
		rc, _, _, err := s.files.Get(ctx, objectKey)
		if err != nil {
			if !errors.Is(err, file.ErrNotFound) {
				logging.WarnS("bundle skipped unreadable file", "objectKey", objectKey, "err", err)
			}
			return rawURL
		}
		data, readErr := io.ReadAll(rc)
		_ = rc.Close()
		if readErr != nil || len(data) == 0 {
			return rawURL
		}
		sum := sha256.Sum256(data)
		shaHex := hex.EncodeToString(sum[:])
		ext := sanitizeExt(filepath.Ext(objectKey))
		fileKey := shaHex + ext
		filesData[fileKey] = data
		mapping := FileMapping{
			OriginalURL: canonicalOrig,
			ArchivePath: "files/" + fileKey,
			FileKey:     fileKey,
			SHA256:      shaHex,
			Ext:         ext,
			Size:        int64(len(data)),
		}
		fileMappingsByOrig[canonicalOrig] = mapping
		sceneFileKeys[fileKey] = struct{}{}
		return RuntimeFilesPrefix + fileKey
	}

	queue := []string{entryID}
	visitedScenes := make(map[string]bool)
	units := make([]*BundleSceneUnit, 0, 4)
	allDatasetIDs := make(map[string]struct{})

	for len(queue) > 0 {
		currID := queue[0]
		queue = queue[1:]
		if visitedScenes[currID] {
			continue
		}
		visitedScenes[currID] = true

		rec, rawScene, err := s.scenes.GetRecord(ctx, currID)
		if err != nil {
			if currID == entryID {
				return nil, err
			}
			// A deleted or missing target scene in a stale button link should not block
			// packaging the entry scene.
			logging.WarnS("skipping missing referenced scene during bundle scan", "sceneId", currID, "err", err)
			continue
		}

		unit, err := s.buildSceneUnit(ctx, rec, rawScene, lt, rewriteFileURL)
		if err != nil {
			return nil, err
		}
		units = append(units, unit)

		for _, dsID := range unit.AllowedDatasetIDs {
			allDatasetIDs[dsID] = struct{}{}
		}
		for _, refID := range unit.ReferencedSceneIDs {
			if !visitedScenes[refID] {
				queue = append(queue, refID)
			}
		}
	}

	// Collect datasets and their backing datasources.
	sortedDatasetIDs := sortedKeys(allDatasetIDs)
	datasets := make([]*dataset.Dataset, 0, len(sortedDatasetIDs))
	datasourceIDSet := make(map[string]struct{})
	if s.datasets != nil {
		for _, dsID := range sortedDatasetIDs {
			d, err := s.datasets.GetByID(ctx, dsID)
			if err != nil {
				logging.WarnS("skipping missing dataset referenced by scene", "datasetId", dsID, "err", err)
				continue
			}
			datasets = append(datasets, d)
			if strings.TrimSpace(d.DatasourceID) != "" {
				datasourceIDSet[d.DatasourceID] = struct{}{}
			}
		}
	}

	actualDatasetIDs := make([]string, 0, len(datasets))
	for _, d := range datasets {
		actualDatasetIDs = append(actualDatasetIDs, d.ID)
	}
	sort.Strings(actualDatasetIDs)

	sortedDatasourceIDs := sortedKeys(datasourceIDSet)
	datasources := make([]*datasource.Datasource, 0, len(sortedDatasourceIDs))
	if s.datasources != nil {
		for _, srcID := range sortedDatasourceIDs {
			ds, err := s.datasources.GetByID(ctx, srcID)
			if err != nil {
				logging.WarnS("skipping missing datasource referenced by dataset", "datasourceId", srcID, "err", err)
				continue
			}
			cloned := cloneDatasource(ds, opts.IncludeCredentials)
			datasources = append(datasources, cloned)
		}
	}

	actualDatasourceIDs := make([]string, 0, len(datasources))
	for _, ds := range datasources {
		actualDatasourceIDs = append(actualDatasourceIDs, ds.ID)
	}
	sort.Strings(actualDatasourceIDs)

	manifestScenes := make([]ManifestSceneEntry, 0, len(units))
	for _, u := range units {
		manifestScenes = append(manifestScenes, ManifestSceneEntry{
			ID:          u.ID,
			Name:        u.Name,
			Category:    u.Category,
			Mode:        u.Mode,
			NodeCount:   u.NodeCount,
			UpdatedAt:   u.UpdatedAt,
			ArchivePath: "scenes/" + u.ID + ".json",
		})
	}

	fileMappings := make([]FileMapping, 0, len(fileMappingsByOrig))
	for _, m := range fileMappingsByOrig {
		fileMappings = append(fileMappings, m)
	}
	sort.Slice(fileMappings, func(i, j int) bool {
		return fileMappings[i].ArchivePath < fileMappings[j].ArchivePath
	})

	releaseVer := strings.TrimSpace(opts.ReleaseVersion)
	if releaseVer == "" {
		releaseVer = "v1"
	}
	operator := strings.TrimSpace(opts.Operator)
	if operator == "" {
		operator = "system"
	}

	manifest := Manifest{
		FormatVersion:       FormatVersion,
		PackageID:           apis.NewID(),
		BuiltAt:             time.Now().UTC(),
		BuiltBy:             operator,
		ReleaseVersion:      releaseVer,
		Options:             cloneOptionMap(opts.Options),
		CredentialsIncluded: opts.IncludeCredentials,
		EntrySceneID:        entryID,
		Scenes:              manifestScenes,
		DatasourceIDs:       actualDatasourceIDs,
		DatasetIDs:          actualDatasetIDs,
		FileMappings:        fileMappings,
		Checksums:           make(map[string]string),
	}

	return &BuiltBundle{
		Manifest:    manifest,
		Scenes:      units,
		Datasources: datasources,
		Datasets:    datasets,
		Files:       filesData,
	}, nil
}

func (s *Scanner) buildSceneUnit(
	ctx context.Context,
	rec *scene.Scene,
	rawScene json.RawMessage,
	lt lookupTables,
	rewriteFileURL func(rawURL string, sceneFileKeys map[string]struct{}) string,
) (*BundleSceneUnit, error) {
	var sceneVal any
	if err := json.Unmarshal(rawScene, &sceneVal); err != nil {
		return nil, fmt.Errorf("decode scene %s: %w", rec.ID, err)
	}
	sceneObj, ok := sceneVal.(map[string]any)
	if !ok {
		return nil, fmt.Errorf("scene %s root must be JSON object", rec.ID)
	}

	// Build connection resolver for this scene (id / name / datasetId -> datasetId).
	connToDataset := extractSceneConnectionMap(sceneObj, lt)

	refSceneSet := make(map[string]struct{})
	assetIDQueue := make([]string, 0)
	assetQueued := make(map[string]bool)
	datasetIDSet := make(map[string]struct{})
	controlMap := make(map[string]*ControlTarget)
	sceneFileKeys := make(map[string]struct{})

	enqueueAsset := func(rawRef string, preferredKind string) {
		trimmed := strings.TrimSpace(rawRef)
		if trimmed == "" {
			return
		}
		normalized := trimmed
		if strings.HasPrefix(normalized, "panel:") {
			normalized = strings.TrimSpace(strings.TrimPrefix(normalized, "panel:"))
		}
		if normalized == "" {
			return
		}
		resolved := ""
		if preferredKind != "" {
			resolved = lt.assetIDByRef[preferredKind+":"+normalized]
		}
		if resolved == "" {
			resolved = lt.assetIDByRef[normalized]
		}
		if resolved == "" {
			// `showPanel2d` may reference a canvas node id, not a resource asset.
			if preferredKind == "panel" && !strings.HasPrefix(trimmed, "panel:") {
				return
			}
			// Still attempt direct ID lookup if lookup table didn't list it.
			resolved = normalized
		}
		if !assetQueued[resolved] {
			assetQueued[resolved] = true
			assetIDQueue = append(assetIDQueue, resolved)
		}
	}

	addDatasetRef := func(rawRef string) string {
		resolved := resolveDatasetID(rawRef, connToDataset, lt)
		if resolved != "" {
			datasetIDSet[resolved] = struct{}{}
		}
		return resolved
	}

	addSceneRef := func(rawRef string) {
		trimmed := strings.TrimSpace(rawRef)
		if trimmed == "" {
			return
		}
		resolved := lt.sceneIDByRef[trimmed]
		if resolved == "" {
			resolved = trimmed
		}
		if resolved != "" && resolved != rec.ID {
			refSceneSet[resolved] = struct{}{}
		}
	}

	scanJSONTree(sceneObj, addSceneRef, enqueueAsset, addDatasetRef, controlMap)

	// Rewrite /api/v1/files/* inside scene document.
	rewrittenSceneObj := rewriteStringsInTree(sceneObj, func(str string) string {
		return rewriteFileURL(str, sceneFileKeys)
	})
	rewrittenSceneBytes, err := json.Marshal(rewrittenSceneObj)
	if err != nil {
		return nil, fmt.Errorf("marshal rewritten scene %s: %w", rec.ID, err)
	}

	thumbURL := strings.TrimSpace(rec.ThumbnailURL)
	if thumbURL != "" {
		thumbURL = rewriteFileURL(thumbURL, sceneFileKeys)
	}

	// Recursively resolve and inline referenced custom resource assets (symbols, panels, composite models).
	inlinedResources := make([]json.RawMessage, 0, len(assetIDQueue))
	if s.resources != nil {
		for idx := 0; idx < len(assetIDQueue); idx++ {
			assetID := assetIDQueue[idx]
			detail, err := s.resources.GetAssetDetail(ctx, assetID)
			if err != nil || detail == nil || detail.Meta == nil {
				continue
			}
			assetObj := mergeAssetDetailToMap(detail)
			// Scan nested assets/datasets/scenes inside panel or composite icon assets!
			scanJSONTree(assetObj, addSceneRef, enqueueAsset, addDatasetRef, controlMap)
			rewrittenAsset := rewriteStringsInTree(assetObj, func(str string) string {
				return rewriteFileURL(str, sceneFileKeys)
			})
			rawAsset, marshalErr := json.Marshal(rewrittenAsset)
			if marshalErr == nil {
				inlinedResources = append(inlinedResources, rawAsset)
			}
		}
	}

	controls := make([]ControlTarget, 0, len(controlMap))
	for _, ct := range controlMap {
		sort.Strings(ct.Variables)
		controls = append(controls, *ct)
	}
	sort.Slice(controls, func(i, j int) bool {
		if controls[i].DatasetID != controls[j].DatasetID {
			return controls[i].DatasetID < controls[j].DatasetID
		}
		return controls[i].Transport < controls[j].Transport
	})

	mode := strings.TrimSpace(rec.Mode)
	if mode == "" {
		if rec.Category == "scene3d" {
			mode = "3d"
		} else {
			mode = "2d"
		}
	}

	return &BundleSceneUnit{
		ID:                    rec.ID,
		Name:                  rec.Name,
		Description:           rec.Description,
		Category:              rec.Category,
		Mode:                  mode,
		ThumbnailURL:          thumbURL,
		NodeCount:             rec.NodeCount,
		UpdatedAt:             rec.UpdatedAt.UTC(),
		Scene:                 rewrittenSceneBytes,
		Resources:             inlinedResources,
		ReferencedSceneIDs:    sortedKeys(refSceneSet),
		AllowedDatasetIDs:     sortedKeys(datasetIDSet),
		AllowedControlTargets: controls,
		FileKeys:              sortedKeys(sceneFileKeys),
	}, nil
}

func extractSceneConnectionMap(sceneObj map[string]any, lt lookupTables) map[string]string {
	out := make(map[string]string)
	conns, ok := sceneObj["connections"].([]any)
	if !ok {
		return out
	}
	for _, rawConn := range conns {
		m, ok := rawConn.(map[string]any)
		if !ok {
			continue
		}
		dsRaw := asString(m["datasetId"])
		dsID := lt.datasetIDByRef[dsRaw]
		if dsID == "" {
			dsID = dsRaw
		}
		if dsID == "" {
			continue
		}
		out[dsID] = dsID
		if id := asString(m["id"]); id != "" {
			out[id] = dsID
		}
		if name := asString(m["name"]); name != "" {
			out[name] = dsID
		}
	}
	return out
}

func resolveDatasetID(raw string, connMap map[string]string, lt lookupTables) string {
	trimmed := strings.TrimSpace(raw)
	if trimmed == "" {
		return ""
	}
	if mapped, ok := connMap[trimmed]; ok && mapped != "" {
		return mapped
	}
	if mapped, ok := lt.datasetIDByRef[trimmed]; ok && mapped != "" {
		return mapped
	}
	return trimmed
}

func scanJSONTree(
	node any,
	addSceneRef func(string),
	enqueueAsset func(ref string, preferredKind string),
	addDatasetRef func(string) string,
	controlMap map[string]*ControlTarget,
) {
	switch v := node.(type) {
	case []any:
		for _, item := range v {
			scanJSONTree(item, addSceneRef, enqueueAsset, addDatasetRef, controlMap)
		}
	case map[string]any:
		// 1. Cross-scene references.
		for _, sceneKey := range []string{"targetSceneId", "embedSceneId", "bannerSceneId", "sceneId"} {
			if ref := asString(v[sceneKey]); ref != "" {
				addSceneRef(ref)
			}
		}
		actionType := asString(v["type"])
		if actionType == "switchPage" || actionType == "switchScene" || actionType == "openDialog" {
			if ref := asString(v["sceneURL"]); ref != "" {
				addSceneRef(ref)
			}
		}

		// 2. Resource asset references (symbols, panels, composite 3D assets).
		for _, assetKey := range []string{"resourceAssetId", "panelAssetId", "assetId"} {
			if ref := asString(v[assetKey]); ref != "" {
				enqueueAsset(ref, "")
			}
		}
		if actionType == "showPanel2d" || actionType == "panelControl" {
			if params, ok := v["params"].(map[string]any); ok {
				if panelRef := asString(params["panel"]); panelRef != "" {
					enqueueAsset(panelRef, "panel")
				}
				if qRef := asString(params["queryId"]); qRef != "" {
					addDatasetRef(qRef)
				}
			}
		}

		// 3. Direct datasetId references (bindings, chartData, connections, dataPointConfig).
		if dsRef := asString(v["datasetId"]); dsRef != "" {
			addDatasetRef(dsRef)
		}

		// 4. queryControl / interfaceControl action references.
		if actionType == "queryControl" || actionType == "interfaceControl" {
			if urlRef := asString(v["url"]); urlRef != "" {
				addDatasetRef(urlRef)
			}
			if params, ok := v["params"].(map[string]any); ok {
				if connRef := asString(params["connectionId"]); connRef != "" {
					addDatasetRef(connRef)
				}
				if qRef := asString(params["queryId"]); qRef != "" {
					addDatasetRef(qRef)
				}
			}
		}

		// 5. Reverse-control action (`issuingControl`) whitelist extraction.
		if actionType == "issuingControl" {
			params, _ := v["params"].(map[string]any)
			extractIssuingControlTarget(v, params, addDatasetRef, controlMap)
		}

		for _, child := range v {
			scanJSONTree(child, addSceneRef, enqueueAsset, addDatasetRef, controlMap)
		}
	}
}

func extractIssuingControlTarget(
	action map[string]any,
	params map[string]any,
	addDatasetRef func(string) string,
	controlMap map[string]*ControlTarget,
) {
	if params == nil {
		params = action
	}
	rawTransport := asString(params["transport"])
	httpQueryID := asString(params["httpQueryId"])
	equipUUID := asString(params["equipUuid"])

	transport := "harnsGateway"
	switch {
	case rawTransport == "harnsGateway" || rawTransport == "http" || rawTransport == "ws":
		transport = rawTransport
	case httpQueryID != "":
		transport = "http"
	case equipUUID != "":
		transport = "ws"
	}

	if transport == "http" {
		dsID := addDatasetRef(httpQueryID)
		if dsID == "" {
			return
		}
		key := dsID + "|http"
		ct, exists := controlMap[key]
		if !exists {
			ct = &ControlTarget{
				DatasetID:         dsID,
				Transport:         "http",
				AllowAllVariables: true,
			}
			controlMap[key] = ct
		} else {
			ct.AllowAllVariables = true
		}
		return
	}

	rawTarget := asString(params["datasetId"])
	if rawTarget == "" {
		rawTarget = asString(params["dataset"])
	}
	dsID := addDatasetRef(rawTarget)
	if dsID == "" {
		return
	}

	rawVar := firstNonEmpty(
		asString(params["variableName"]),
		asString(params["controlParam"]),
		asString(params["controlCode"]),
	)
	varName := strings.TrimSpace(strings.TrimPrefix(rawVar, "point@"))
	valueMode := asString(params["valueMode"])
	valueType := asString(params["valueType"])
	isScriptMode := valueMode == "script" || valueType == "custom"

	key := dsID + "|" + transport
	ct, exists := controlMap[key]
	if !exists {
		ct = &ControlTarget{
			DatasetID: dsID,
			Transport: transport,
		}
		controlMap[key] = ct
	}
	if isScriptMode || varName == "" {
		// Script filter functions may dynamically return `[{ name: '...', value: ... }]`
		// within this dataset, while still remaining locked to `dsID`.
		if isScriptMode {
			ct.AllowAllVariables = true
		}
	}
	if varName != "" && !containsString(ct.Variables, varName) {
		ct.Variables = append(ct.Variables, varName)
	}
}

// mergeAssetDetailToMap constructs the frontend ResourceAsset JSON shape from backend AssetDetail,
// matching Studio's `mergeRemoteMetaToResourceAsset` in `resource-api.ts`.
func mergeAssetDetailToMap(detail *resource.AssetDetail) map[string]any {
	meta := detail.Meta
	contentMap := make(map[string]any)
	if len(detail.Content) > 0 {
		_ = json.Unmarshal(detail.Content, &contentMap)
	}

	defaultW := 360.0
	defaultH := 240.0
	if meta.Kind == "symbol" {
		defaultW = 60
		defaultH = 60
	}
	width := asFloatOrDefault(contentMap["width"], defaultW)
	height := asFloatOrDefault(contentMap["height"], defaultH)
	category := strings.TrimSpace(meta.CategoryName)
	if category == "" {
		category = asString(contentMap["category"])
	}
	if category == "" {
		category = "自定义"
	}
	canvasMode := strings.TrimSpace(meta.CanvasMode)
	if canvasMode == "" {
		canvasMode = "2d"
	}
	states, _ := sliceOrEmpty(contentMap["states"]).([]any)
	if len(states) == 0 && meta.StateCount > 0 {
		states = make([]any, 0, meta.StateCount)
		for i := 0; i < meta.StateCount; i++ {
			states = append(states, map[string]any{
				"id":   fmt.Sprintf("st-remote-%d", i),
				"name": fmt.Sprintf("状态 %d", i+1),
			})
		}
	}
	out := map[string]any{
		"id":           meta.ID,
		"name":         meta.Name,
		"kind":         meta.Kind,
		"category":     category,
		"canvasMode":   canvasMode,
		"width":        width,
		"height":       height,
		"description":  meta.Description,
		"createdAt":    meta.CreatedAt.UTC().Format(time.RFC3339Nano),
		"updatedAt":    meta.UpdatedAt.UTC().Format(time.RFC3339Nano),
		"nodes2d":      sliceOrEmpty(contentMap["nodes2d"]),
		"nodes3d":      sliceOrEmpty(contentMap["nodes3d"]),
		"states":       states,
		"dataBindings": sliceOrEmpty(contentMap["dataBindings"]),
		"animBindings": sliceOrEmpty(contentMap["animBindings"]),
	}
	if meta.ThumbnailURL != "" {
		out["thumbnailUrl"] = meta.ThumbnailURL
	} else if v := asString(contentMap["thumbnailUrl"]); v != "" {
		out["thumbnailUrl"] = v
	}
	if meta.ImageURL != "" {
		out["imageUrl"] = meta.ImageURL
	} else if v := asString(contentMap["imageUrl"]); v != "" {
		out["imageUrl"] = v
	}
	for _, optKey := range []string{"defaultStateId", "iconCanvas", "plugin", "theme"} {
		if val, exists := contentMap[optKey]; exists && val != nil {
			out[optKey] = val
		}
	}
	return out
}

func rewriteStringsInTree(node any, fn func(string) string) any {
	switch v := node.(type) {
	case string:
		return fn(v)
	case []any:
		out := make([]any, len(v))
		for i, item := range v {
			out[i] = rewriteStringsInTree(item, fn)
		}
		return out
	case map[string]any:
		out := make(map[string]any, len(v))
		for k, item := range v {
			out[k] = rewriteStringsInTree(item, fn)
		}
		return out
	default:
		return node
	}
}

func parseStudioFileObjectKey(raw string) (objectKey string, canonicalOrig string, ok bool) {
	trimmed := strings.TrimSpace(raw)
	if trimmed == "" {
		return "", "", false
	}
	pathPart := trimmed
	if strings.HasPrefix(trimmed, "http://") || strings.HasPrefix(trimmed, "https://") {
		parsed, err := url.Parse(trimmed)
		if err != nil || !strings.HasPrefix(parsed.Path, StudioFilesPrefix) {
			return "", "", false
		}
		pathPart = parsed.Path
	} else if idx := strings.IndexByte(pathPart, '?'); idx >= 0 {
		pathPart = pathPart[:idx]
	}
	if !strings.HasPrefix(pathPart, StudioFilesPrefix) {
		return "", "", false
	}
	rel := strings.TrimPrefix(pathPart, StudioFilesPrefix)
	rel = strings.TrimPrefix(rel, "/")
	if rel == "" || strings.Contains(rel, "..") || strings.Contains(rel, "\\") {
		return "", "", false
	}
	cleaned := strings.TrimPrefix(path.Clean("/"+rel), "/")
	parts := strings.SplitN(cleaned, "/", 2)
	if len(parts) != 2 || parts[0] == "" || parts[1] == "" {
		return "", "", false
	}
	return cleaned, StudioFilesPrefix + cleaned, true
}

func sanitizeExt(rawExt string) string {
	ext := strings.ToLower(strings.TrimSpace(rawExt))
	if len(ext) == 0 || len(ext) > 16 || !strings.HasPrefix(ext, ".") {
		return ""
	}
	for _, r := range ext[1:] {
		if !((r >= 'a' && r <= 'z') || (r >= '0' && r <= '9')) {
			return ""
		}
	}
	return ext
}

var sensitiveDatasourceKeys = map[string]bool{
	"password":        true,
	"passwd":          true,
	"pwd":             true,
	"token":           true,
	"apitoken":        true,
	"accesstoken":     true,
	"secret":          true,
	"secretkey":       true,
	"clientsecret":    true,
	"accesskeysecret": true,
	"saslpassword":    true,
	"authkey":         true,
	"privatekey":      true,
	"clientkey":       true,
	"authorization":   true,
}

func cloneDatasource(ds *datasource.Datasource, includeCredentials bool) *datasource.Datasource {
	cp := *ds
	if len(ds.Config) == 0 {
		cp.Config = json.RawMessage(`{}`)
		return &cp
	}
	if includeCredentials {
		cp.Config = append(json.RawMessage(nil), ds.Config...)
		return &cp
	}
	var cfgVal any
	if err := json.Unmarshal(ds.Config, &cfgVal); err != nil {
		cp.Config = json.RawMessage(`{}`)
		return &cp
	}
	scrubbed := scrubSensitiveJSON(cfgVal)
	if raw, err := json.Marshal(scrubbed); err == nil {
		cp.Config = raw
	} else {
		cp.Config = json.RawMessage(`{}`)
	}
	return &cp
}

func scrubSensitiveJSON(node any) any {
	switch v := node.(type) {
	case map[string]any:
		out := make(map[string]any, len(v))
		for k, val := range v {
			normKey := strings.ToLower(strings.ReplaceAll(strings.ReplaceAll(k, "_", ""), "-", ""))
			if sensitiveDatasourceKeys[normKey] {
				out[k] = ""
				continue
			}
			out[k] = scrubSensitiveJSON(val)
		}
		return out
	case []any:
		out := make([]any, len(v))
		for i, item := range v {
			out[i] = scrubSensitiveJSON(item)
		}
		return out
	default:
		return node
	}
}

func sortedKeys(m map[string]struct{}) []string {
	if len(m) == 0 {
		return []string{}
	}
	out := make([]string, 0, len(m))
	for k := range m {
		out = append(out, k)
	}
	sort.Strings(out)
	return out
}

func asString(v any) string {
	s, ok := v.(string)
	if !ok {
		return ""
	}
	return strings.TrimSpace(s)
}

func asFloatOrDefault(v any, def float64) float64 {
	switch n := v.(type) {
	case float64:
		if n > 0 {
			return n
		}
	case int:
		if n > 0 {
			return float64(n)
		}
	}
	return def
}

func sliceOrEmpty(v any) any {
	if arr, ok := v.([]any); ok && arr != nil {
		return arr
	}
	return []any{}
}

func firstNonEmpty(vals ...string) string {
	for _, v := range vals {
		if strings.TrimSpace(v) != "" {
			return strings.TrimSpace(v)
		}
	}
	return ""
}

func containsString(list []string, target string) bool {
	for _, item := range list {
		if item == target {
			return true
		}
	}
	return false
}

func cloneOptionMap(src map[string]any) map[string]any {
	if len(src) == 0 {
		return nil
	}
	out := make(map[string]any, len(src))
	for k, v := range src {
		out[k] = v
	}
	return out
}
