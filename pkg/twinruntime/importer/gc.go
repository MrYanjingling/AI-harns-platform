package importer

import (
	"context"
	"database/sql"
	"os"
	"path/filepath"
	"strings"

	"harns-platform/pkg/twin/apis/response"
	"harns-platform/pkg/twin/datasource"
	"harns-platform/pkg/twin/logging"
	"harns-platform/pkg/twinruntime/store"
)

// DeleteSceneResult reports the scene deleted and any zero-reference orphan resources garbage-collected.
type DeleteSceneResult struct {
	DeletedSceneID     string   `json:"deletedSceneId"`
	DeletedDatasources []string `json:"deletedDatasources"`
	DeletedDatasets    []string `json:"deletedDatasets"`
	DeletedFiles       []string `json:"deletedFiles"`
}

// DeleteScene deletes a runtime scene, its publish links, and any zero-reference orphan datasets,
// datasources, and CAS static files. If another scene references sceneID via `dep_type = 'scene'`
// and force is false, it returns HTTP 409 Conflict listing the referencing scenes.
func (imp *Importer) DeleteScene(ctx context.Context, sceneID string, force bool) (*DeleteSceneResult, error) {
	id := strings.TrimSpace(sceneID)
	if id == "" {
		return nil, response.ErrBadRequest("场景 ID 不能为空")
	}

	res := &DeleteSceneResult{
		DeletedSceneID:     id,
		DeletedDatasources: make([]string, 0),
		DeletedDatasets:    make([]string, 0),
		DeletedFiles:       make([]string, 0),
	}

	err := imp.st.WithTx(ctx, func(tx *sql.Tx) error {
		if _, err := imp.st.GetSceneQ(ctx, tx, id); err != nil {
			return err
		}
		refScenes, err := imp.st.ListReferencingScenesQ(ctx, tx, id)
		if err != nil {
			return err
		}
		if len(refScenes) > 0 && !force {
			return response.ErrConflict("该场景正被以下场景引用，无法直接删除: " + strings.Join(refScenes, "、"))
		}

		oldDeps, err := imp.st.ListSceneDepsQ(ctx, tx, id)
		if err != nil {
			return err
		}
		if err := imp.st.DeleteSceneDepsQ(ctx, tx, id); err != nil {
			return err
		}
		if err := imp.st.DeleteSceneQ(ctx, tx, id); err != nil {
			return err
		}

		// Garbage-collect datasets first, then datasources, then CAS files when reference count drops to 0.
		for _, dep := range oldDeps {
			if dep.DepType != store.DepTypeDataset {
				continue
			}
			cnt, cErr := imp.st.CountTargetRefsQ(ctx, tx, store.DepTypeDataset, dep.DepID)
			if cErr != nil {
				return cErr
			}
			if cnt == 0 {
				if dErr := imp.st.DeleteDatasetQ(ctx, tx, dep.DepID); dErr != nil {
					return dErr
				}
				res.DeletedDatasets = append(res.DeletedDatasets, dep.DepID)
			}
		}

		for _, dep := range oldDeps {
			if dep.DepType != store.DepTypeDatasource {
				continue
			}
			cnt, cErr := imp.st.CountTargetRefsQ(ctx, tx, store.DepTypeDatasource, dep.DepID)
			if cErr != nil {
				return cErr
			}
			if cnt == 0 {
				if dErr := imp.st.DeleteDatasourceQ(ctx, tx, dep.DepID); dErr != nil {
					return dErr
				}
				res.DeletedDatasources = append(res.DeletedDatasources, dep.DepID)
			}
		}

		for _, dep := range oldDeps {
			if dep.DepType != store.DepTypeFile {
				continue
			}
			cnt, cErr := imp.st.CountTargetRefsQ(ctx, tx, store.DepTypeFile, dep.DepID)
			if cErr != nil {
				return cErr
			}
			if cnt == 0 {
				res.DeletedFiles = append(res.DeletedFiles, dep.DepID)
			}
		}
		return nil
	})
	if err != nil {
		return nil, err
	}

	for _, dsID := range res.DeletedDatasources {
		datasource.EvictDatasourcePool(dsID)
	}
	if imp.fileDir != "" {
		for _, fk := range res.DeletedFiles {
			if isSafeCASFileKey(fk) {
				_ = os.Remove(filepath.Join(imp.fileDir, fk))
			}
		}
	}
	if imp.rtCache != nil {
		if reloadErr := imp.rtCache.Reload(ctx); reloadErr != nil {
			logging.ErrorS(reloadErr, "reload runtime cache after scene delete failed", "sceneId", id)
			return nil, reloadErr
		}
	}

	logging.InfoS("deleted runtime scene with GC",
		"sceneId", id,
		"force", force,
		"deletedDatasources", len(res.DeletedDatasources),
		"deletedDatasets", len(res.DeletedDatasets),
		"deletedFiles", len(res.DeletedFiles),
	)
	return res, nil
}
