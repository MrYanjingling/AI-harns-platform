package importer

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"sort"
	"strconv"
	"strings"
	"time"

	"harns-platform/pkg/twin/apis/response"
	"harns-platform/pkg/twin/bundle"
	"harns-platform/pkg/twin/datasource"
	"harns-platform/pkg/twin/logging"
	"harns-platform/pkg/twinruntime/cache"
	"harns-platform/pkg/twinruntime/store"
)

// ImportOptions controls how an incoming `.twinpkg` merges with existing runtime state.
type ImportOptions struct {
	ForceOverrideDatasets    bool
	ForceOverrideDatasetsSet bool
	Operator                 string
}

// ImportResult summarizes a completed `.twinpkg` import transaction.
type ImportResult struct {
	PackageID          string   `json:"packageId"`
	EntrySceneID       string   `json:"entrySceneId"`
	EntrySceneName     string   `json:"entrySceneName"`
	ReleaseVersion     string   `json:"releaseVersion"`
	ImportedScenes     []string `json:"importedScenes"`
	SkippedOlderScenes []string `json:"skippedOlderScenes"`
	DatasourcesAdded   int      `json:"datasourcesAdded"`
	DatasourcesUpdated int      `json:"datasourcesUpdated"`
	DatasourcesKept    int      `json:"datasourcesKept"`
	DatasetsUpserted   int      `json:"datasetsUpserted"`
	FilesWritten       int      `json:"filesWritten"`
	FilesDeleted       int      `json:"filesDeleted"`
}

// Importer executes atomic `.twinpkg` bundle imports and reference-counted scene GC.
type Importer struct {
	st         *store.Store
	rtCache    *cache.RuntimeCache
	fileDir    string
	sceneQuota func(map[string]int) error
}

func New(st *store.Store, rtCache *cache.RuntimeCache, fileDir string) *Importer {
	return &Importer{
		st:      st,
		rtCache: rtCache,
		fileDir: strings.TrimSpace(fileDir),
	}
}

func (imp *Importer) SetSceneQuotaChecker(fn func(map[string]int) error) {
	imp.sceneQuota = fn
}

func (imp *Importer) checkSceneQuota(ctx context.Context, parsed *bundle.ParsedBundle) error {
	if imp.sceneQuota == nil || parsed == nil {
		return nil
	}
	counts := map[string]int{}
	rows, err := imp.st.DB().QueryContext(ctx, "SELECT id, category FROM runtime_scene")
	if err == nil {
		existing := map[string]string{}
		for rows.Next() {
			var id, category string
			if rows.Scan(&id, &category) == nil {
				existing[id] = category
			}
		}
		_ = rows.Close()
		for _, unit := range parsed.Scenes {
			if unit == nil || unit.ID == "" {
				continue
			}
			if _, ok := existing[unit.ID]; !ok {
				existing[unit.ID] = unit.Category
			} else {
				existing[unit.ID] = unit.Category
			}
		}
		for _, category := range existing {
			counts[category]++
		}
	} else {
		for _, unit := range parsed.Scenes {
			if unit != nil && unit.ID != "" {
				counts[unit.Category]++
			}
		}
	}
	return imp.sceneQuota(counts)
}

func parseReleaseVersion(raw string) ([]int, string, bool) {
	v := strings.TrimSpace(raw)
	v = strings.TrimPrefix(strings.TrimPrefix(v, "v"), "V")
	if v == "" {
		v = "1.0.0"
	}
	prerelease := ""
	if idx := strings.IndexAny(v, "-+"); idx >= 0 {
		if v[idx] == '-' {
			prerelease = strings.ToLower(strings.TrimSpace(v[idx+1:]))
		}
		v = v[:idx]
	}
	parts := strings.Split(v, ".")
	nums := make([]int, 0, len(parts))
	for _, p := range parts {
		n, err := strconv.Atoi(strings.TrimSpace(p))
		if err != nil {
			return nil, "", false
		}
		nums = append(nums, n)
	}
	if len(nums) == 0 {
		return nil, "", false
	}
	return nums, prerelease, true
}

func compareReleaseVersions(a, b string) (int, bool) {
	an, ap, aok := parseReleaseVersion(a)
	bn, bp, bok := parseReleaseVersion(b)
	if !aok || !bok {
		return 0, false
	}
	maxLen := len(an)
	if len(bn) > maxLen {
		maxLen = len(bn)
	}
	for i := 0; i < maxLen; i++ {
		var av, bv int
		if i < len(an) {
			av = an[i]
		}
		if i < len(bn) {
			bv = bn[i]
		}
		if av != bv {
			if av < bv {
				return -1, true
			}
			return 1, true
		}
	}
	if ap == bp {
		return 0, true
	}
	if ap == "" {
		return 1, true
	}
	if bp == "" {
		return -1, true
	}
	return strings.Compare(ap, bp), true
}

func (imp *Importer) validateEntrySceneVersion(ctx context.Context, parsed *bundle.ParsedBundle) error {
	if imp == nil || parsed == nil {
		return nil
	}
	entryID := strings.TrimSpace(parsed.Manifest.EntrySceneID)
	if entryID == "" {
		return nil
	}
	incoming := strings.TrimSpace(parsed.Manifest.ReleaseVersion)
	if incoming == "" {
		incoming = "v1"
	}
	entryName := entryID
	found := false
	for _, unit := range parsed.Scenes {
		if unit != nil && strings.TrimSpace(unit.ID) == entryID {
			found = true
			if strings.TrimSpace(unit.Name) != "" {
				entryName = strings.TrimSpace(unit.Name)
			}
			break
		}
	}
	if !found {
		return nil
	}
	existing, err := imp.st.GetScene(ctx, entryID)
	if err != nil {
		var apiErr *response.APIError
		if errors.As(err, &apiErr) && apiErr.HTTPStatus == 404 {
			return nil
		}
		return err
	}
	if existing == nil || strings.TrimSpace(existing.ReleaseVersion) == "" {
		return nil
	}
	cmp, ok := compareReleaseVersions(incoming, existing.ReleaseVersion)
	if ok && cmp < 0 {
		return response.ErrBadRequest(fmt.Sprintf(
			"场景 [%s] 当前版本 %s 高于导入版本 %s，禁止降级导入",
			entryName, existing.ReleaseVersion, incoming,
		))
	}
	return nil
}

// ImportZip verifies and imports a `.twinpkg` archive from r.
func (imp *Importer) ImportZip(
	ctx context.Context,
	r io.ReaderAt,
	size int64,
	opts ImportOptions,
) (*ImportResult, error) {
	parsed, err := bundle.ReadZip(r, size)
	if err != nil {
		return nil, response.ErrBadRequest("解析离线运行包失败: " + err.Error())
	}
	return imp.ImportParsed(ctx, parsed, opts)
}

// ImportParsed atomically writes CAS static files, merges datasources/datasets/scenes in a single
// SQL transaction, preserves all existing publish links (creating 0 default links), evicts modified
// datasource pools, and reloads the in-memory RuntimeCache.
func (imp *Importer) ImportParsed(
	ctx context.Context,
	parsed *bundle.ParsedBundle,
	opts ImportOptions,
) (*ImportResult, error) {
	if parsed == nil {
		return nil, response.ErrBadRequest("运行包内容为空")
	}
	operator := strings.TrimSpace(opts.Operator)
	if operator == "" {
		operator = "admin"
	}
	if !opts.ForceOverrideDatasetsSet {
		if raw, ok := parsed.Manifest.Options["forceOverrideDatasets"]; ok {
			opts.ForceOverrideDatasets = importOptionBool(raw)
		}
	}

	if err := imp.checkSceneQuota(ctx, parsed); err != nil {
		return nil, err
	}
	if err := imp.validateEntrySceneVersion(ctx, parsed); err != nil {
		return nil, err
	}

	res := &ImportResult{
		PackageID:          parsed.Manifest.PackageID,
		EntrySceneID:       parsed.Manifest.EntrySceneID,
		ReleaseVersion:     parsed.Manifest.ReleaseVersion,
		ImportedScenes:     make([]string, 0, len(parsed.Scenes)),
		SkippedOlderScenes: make([]string, 0),
	}

	// Step 1: Write content-addressed files (`<sha256><ext>`) atomically before DB commit.
	filesWritten, err := imp.writeCASFiles(parsed.Files)
	if err != nil {
		return nil, err
	}
	res.FilesWritten = filesWritten

	// Map datasetId -> datasourceId from the bundle so scene dependency edges include backing datasources.
	datasetToDatasource := make(map[string]string, len(parsed.Datasets))
	for _, dt := range parsed.Datasets {
		if dt != nil && strings.TrimSpace(dt.ID) != "" && strings.TrimSpace(dt.DatasourceID) != "" {
			datasetToDatasource[strings.TrimSpace(dt.ID)] = strings.TrimSpace(dt.DatasourceID)
		}
	}

	evictPoolIDs := make([]string, 0)
	oldFileCandidates := make(map[string]struct{})
	now := time.Now().UTC()

	// Step 2: Single transactional merge across datasources, datasets, scenes, and runtime_scene_dep.
	err = imp.st.WithTx(ctx, func(tx *sql.Tx) error {
		// 2a. Merge datasources: forceOverrideDatasets=true overwrites existing IDs, false keeps them.
		for _, ds := range parsed.Datasources {
			if ds == nil || strings.TrimSpace(ds.ID) == "" {
				continue
			}
			existing, getErr := imp.st.GetRuntimeDatasourceQ(ctx, tx, ds.ID)
			if getErr != nil {
				return getErr
			}
			if existing == nil {
				if insErr := imp.st.InsertRuntimeDatasourceQ(ctx, tx, ds, operator); insErr != nil {
					return insErr
				}
				res.DatasourcesAdded++
				continue
			}
			if !opts.ForceOverrideDatasets {
				res.DatasourcesKept++
				continue
			}
			dsCopy := *ds
			if !parsed.Manifest.CredentialsIncluded {
				dsCopy.Config = MergeRetainedSecrets(existing.Datasource.Config, ds.Config, true)
			}
			if updErr := imp.st.UpdateRuntimeDatasourceFromBundleQ(ctx, tx, &dsCopy, operator); updErr != nil {
				return updErr
			}
			evictPoolIDs = append(evictPoolIDs, ds.ID)
			res.DatasourcesUpdated++
		}

		// 2b. Merge datasets: forceOverrideDatasets=true overwrites existing IDs, false keeps them.
		for _, dt := range parsed.Datasets {
			if dt == nil || strings.TrimSpace(dt.ID) == "" {
				continue
			}
			exists, checkErr := imp.st.RuntimeDatasetExistsQ(ctx, tx, dt.ID)
			if checkErr != nil {
				return checkErr
			}
			if exists && !opts.ForceOverrideDatasets {
				continue
			}
			if upsErr := imp.st.UpsertRuntimeDatasetQ(ctx, tx, dt, exists, operator); upsErr != nil {
				return upsErr
			}
			res.DatasetsUpserted++
		}

		// 2c. Upsert flat scene units (`scenes/<sceneId>.json`) and rebuild `runtime_scene_dep`.
		// Never creates default publish links; existing links on already-imported scenes remain intact.
		for _, unit := range parsed.Scenes {
			if unit == nil || strings.TrimSpace(unit.ID) == "" {
				continue
			}
			isEntry := unit.ID == parsed.Manifest.EntrySceneID
			if isEntry {
				res.EntrySceneName = unit.Name
			}

			existingScene, scErr := imp.st.GetSceneQ(ctx, tx, unit.ID)
			if scErr != nil {
				var apiErr *response.APIError
				if errors.As(scErr, &apiErr) && apiErr.HTTPStatus == 404 {
					existingScene = nil
				} else {
					return scErr
				}
			}

			unitUpd := unit.UpdatedAt.UTC()
			if !isEntry && existingScene != nil && !existingScene.SourceUpdatedAt.IsZero() && !unitUpd.IsZero() && unitUpd.Before(existingScene.SourceUpdatedAt) {
				// Prevent an older accompanying related scene from downgrading an independently hot-updated popup/sub-page.
				res.SkippedOlderScenes = append(res.SkippedOlderScenes, unit.ID)
				continue
			}

			if existingScene != nil {
				oldDeps, depErr := imp.st.ListSceneDepsQ(ctx, tx, unit.ID)
				if depErr != nil {
					return depErr
				}
				for _, dep := range oldDeps {
					if dep.DepType == store.DepTypeFile && strings.TrimSpace(dep.DepID) != "" {
						oldFileCandidates[dep.DepID] = struct{}{}
					}
				}
			}

			status := store.SceneStatusDisabled
			if existingScene != nil {
				status = existingScene.Status
			}
			relVer := strings.TrimSpace(parsed.Manifest.ReleaseVersion)
			if relVer == "" {
				relVer = "v1"
			}

			rtScene := &store.RuntimeScene{
				ID:                    unit.ID,
				Category:              unit.Category,
				Name:                  unit.Name,
				Description:           unit.Description,
				Mode:                  unit.Mode,
				NodeCount:             unit.NodeCount,
				ReleaseVersion:        relVer,
				PackageID:             parsed.Manifest.PackageID,
				ThumbnailURL:          unit.ThumbnailURL,
				SceneJSON:             unit.Scene,
				ResourcesJSON:         unit.Resources,
				ReferencedSceneIDs:    unit.ReferencedSceneIDs,
				AllowedDatasetIDs:     unit.AllowedDatasetIDs,
				AllowedControlTargets: unit.AllowedControlTargets,
				Status:                status,
				SourceUpdatedAt:       unitUpd,
				ImportedBy:            operator,
				ImportedAt:            now,
			}
			if upsErr := imp.st.UpsertSceneQ(ctx, tx, rtScene); upsErr != nil {
				return upsErr
			}

			deps, depErr := imp.collectSceneDeps(ctx, tx, unit, datasetToDatasource)
			if depErr != nil {
				return depErr
			}
			if repErr := imp.st.ReplaceSceneDepsQ(ctx, tx, unit.ID, deps); repErr != nil {
				return repErr
			}
			res.ImportedScenes = append(res.ImportedScenes, unit.ID)
		}

		return nil
	})
	if err != nil {
		logging.ErrorS(err, "import .twinpkg transaction failed", "entrySceneId", parsed.Manifest.EntrySceneID)
		return nil, err
	}

	for _, dsID := range evictPoolIDs {
		datasource.EvictDatasourcePool(dsID)
	}
	deletedFiles := imp.cleanupUnreferencedFiles(ctx, oldFileCandidates)
	res.FilesDeleted = len(deletedFiles)
	if imp.rtCache != nil {
		if reloadErr := imp.rtCache.Reload(ctx); reloadErr != nil {
			logging.ErrorS(reloadErr, "reload runtime cache after import failed")
			return nil, reloadErr
		}
	}

	logging.InfoS("imported .twinpkg bundle",
		"packageId", res.PackageID,
		"entrySceneId", res.EntrySceneID,
		"importedScenes", len(res.ImportedScenes),
		"datasourcesAdded", res.DatasourcesAdded,
		"datasourcesUpdated", res.DatasourcesUpdated,
		"datasourcesKept", res.DatasourcesKept,
		"datasetsUpserted", res.DatasetsUpserted,
		"filesWritten", res.FilesWritten,
		"filesDeleted", res.FilesDeleted,
		"operator", operator,
	)
	return res, nil
}

func (imp *Importer) collectSceneDeps(
	ctx context.Context,
	tx *sql.Tx,
	unit *bundle.BundleSceneUnit,
	datasetToDatasource map[string]string,
) ([]store.SceneDependency, error) {
	deps := make([]store.SceneDependency, 0, len(unit.ReferencedSceneIDs)+len(unit.AllowedDatasetIDs)*2+len(unit.FileKeys))
	for _, refSceneID := range unit.ReferencedSceneIDs {
		if trimmed := strings.TrimSpace(refSceneID); trimmed != "" && trimmed != unit.ID {
			deps = append(deps, store.SceneDependency{
				SceneID: unit.ID,
				DepType: store.DepTypeScene,
				DepID:   trimmed,
			})
		}
	}

	dtSet := make(map[string]struct{}, len(unit.AllowedDatasetIDs)+len(unit.AllowedControlTargets))
	for _, dtID := range unit.AllowedDatasetIDs {
		if trimmed := strings.TrimSpace(dtID); trimmed != "" {
			dtSet[trimmed] = struct{}{}
		}
	}
	for _, ct := range unit.AllowedControlTargets {
		if trimmed := strings.TrimSpace(ct.DatasetID); trimmed != "" {
			dtSet[trimmed] = struct{}{}
		}
	}

	for dtID := range dtSet {
		deps = append(deps, store.SceneDependency{
			SceneID: unit.ID,
			DepType: store.DepTypeDataset,
			DepID:   dtID,
		})
		dsID := datasetToDatasource[dtID]
		if dsID == "" {
			var queriedDS string
			if err := tx.QueryRowContext(ctx, "SELECT datasource_id FROM dataset WHERE id = ?", dtID).Scan(&queriedDS); err == nil {
				dsID = strings.TrimSpace(queriedDS)
				datasetToDatasource[dtID] = dsID
			}
		}
		if dsID != "" {
			deps = append(deps, store.SceneDependency{
				SceneID: unit.ID,
				DepType: store.DepTypeDatasource,
				DepID:   dsID,
			})
		}
	}

	for _, fk := range unit.FileKeys {
		if trimmed := strings.TrimSpace(fk); trimmed != "" {
			deps = append(deps, store.SceneDependency{
				SceneID: unit.ID,
				DepType: store.DepTypeFile,
				DepID:   trimmed,
			})
		}
	}
	return deps, nil
}

func (imp *Importer) cleanupUnreferencedFiles(ctx context.Context, candidates map[string]struct{}) []string {
	if len(candidates) == 0 || imp.fileDir == "" {
		return nil
	}
	deleted := make([]string, 0, len(candidates))
	for fileKey := range candidates {
		if !isSafeCASFileKey(fileKey) {
			continue
		}
		count, err := imp.st.CountTargetRefsQ(ctx, imp.st.DB(), store.DepTypeFile, fileKey)
		if err != nil {
			logging.WarnS("check CAS file references failed", "fileKey", fileKey, "err", err)
			continue
		}
		if count > 0 {
			continue
		}
		target := filepath.Join(imp.fileDir, fileKey)
		if removeErr := os.Remove(target); removeErr != nil && !os.IsNotExist(removeErr) {
			logging.WarnS("remove unreferenced CAS file failed", "fileKey", fileKey, "err", removeErr)
			continue
		}
		deleted = append(deleted, fileKey)
	}
	sort.Strings(deleted)
	return deleted
}

func (imp *Importer) writeCASFiles(files map[string][]byte) (int, error) {
	if len(files) == 0 || imp.fileDir == "" {
		return 0, nil
	}
	if err := os.MkdirAll(imp.fileDir, 0o755); err != nil {
		return 0, fmt.Errorf("prepare runtime file dir: %w", err)
	}
	written := 0
	for fileKey, data := range files {
		if !isSafeCASFileKey(fileKey) {
			return written, response.ErrBadRequest(fmt.Sprintf("非法的静态资源文件名: %q", fileKey))
		}
		target := filepath.Join(imp.fileDir, fileKey)
		if info, statErr := os.Stat(target); statErr == nil && !info.IsDir() && info.Size() == int64(len(data)) {
			continue
		}
		tmpFile, tmpErr := os.CreateTemp(imp.fileDir, ".cas-*")
		if tmpErr != nil {
			return written, fmt.Errorf("create temp file for %s: %w", fileKey, tmpErr)
		}
		tmpName := tmpFile.Name()
		if _, wErr := tmpFile.Write(data); wErr != nil {
			_ = tmpFile.Close()
			_ = os.Remove(tmpName)
			return written, fmt.Errorf("write temp file for %s: %w", fileKey, wErr)
		}
		if cErr := tmpFile.Close(); cErr != nil {
			_ = os.Remove(tmpName)
			return written, fmt.Errorf("close temp file for %s: %w", fileKey, cErr)
		}
		if rErr := os.Rename(tmpName, target); rErr != nil {
			_ = os.Remove(tmpName)
			return written, fmt.Errorf("commit CAS file %s: %w", fileKey, rErr)
		}
		written++
	}
	return written, nil
}

func isSafeCASFileKey(fileKey string) bool {
	trimmed := strings.TrimSpace(fileKey)
	if trimmed == "" || strings.Contains(trimmed, "/") || strings.Contains(trimmed, "\\") || strings.Contains(trimmed, "..") {
		return false
	}
	return filepath.Base(trimmed) == trimmed && !strings.HasPrefix(trimmed, ".")
}

func importOptionBool(v any) bool {
	switch val := v.(type) {
	case bool:
		return val
	case string:
		switch strings.ToLower(strings.TrimSpace(val)) {
		case "true", "1", "yes", "on":
			return true
		default:
			return false
		}
	case float64:
		return val != 0
	case int:
		return val != 0
	default:
		return false
	}
}
