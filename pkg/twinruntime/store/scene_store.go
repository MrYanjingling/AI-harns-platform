package store

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"strings"
	"time"

	"harns-platform/pkg/twin/apis/response"
	"harns-platform/pkg/twin/bundle"
	"harns-platform/pkg/twin/sqlcompat"
	"harns-platform/pkg/twinruntime/migrate"
)

const sceneSummaryCols = `
	id, category, name, description, mode, node_count,
	release_version, release_note, package_id, thumbnail_url,
	referenced_scene_ids, status, source_updated_at, imported_by, imported_at
`

const sceneFullCols = `
	id, category, name, description, mode, node_count,
	release_version, release_note, package_id, thumbnail_url,
	scene_json, resources_json, referenced_scene_ids,
	allowed_dataset_ids, allowed_control_targets,
	status, source_updated_at, imported_by, imported_at
`

func scanRuntimeSceneFull(scanner interface{ Scan(dest ...any) error }) (*RuntimeScene, error) {
	var (
		sc                                RuntimeScene
		rawScene, rawResources, rawRefs   string
		rawDatasets, rawControls          string
		rawSourceUpdatedAt, rawImportedAt any
	)
	if err := scanner.Scan(
		&sc.ID, &sc.Category, &sc.Name, &sc.Description, &sc.Mode, &sc.NodeCount,
		&sc.ReleaseVersion, &sc.ReleaseNote, &sc.PackageID, &sc.ThumbnailURL,
		&rawScene, &rawResources, &rawRefs,
		&rawDatasets, &rawControls,
		&sc.Status, &rawSourceUpdatedAt, &sc.ImportedBy, &rawImportedAt,
	); err != nil {
		return nil, err
	}
	if strings.TrimSpace(rawScene) != "" {
		sc.SceneJSON = json.RawMessage(rawScene)
	} else {
		sc.SceneJSON = json.RawMessage(`{}`)
	}
	sc.ResourcesJSON = make([]json.RawMessage, 0)
	if strings.TrimSpace(rawResources) != "" {
		_ = json.Unmarshal([]byte(rawResources), &sc.ResourcesJSON)
	}
	sc.ReferencedSceneIDs = make([]string, 0)
	if strings.TrimSpace(rawRefs) != "" {
		_ = json.Unmarshal([]byte(rawRefs), &sc.ReferencedSceneIDs)
	}
	sc.AllowedDatasetIDs = make([]string, 0)
	if strings.TrimSpace(rawDatasets) != "" {
		_ = json.Unmarshal([]byte(rawDatasets), &sc.AllowedDatasetIDs)
	}
	sc.AllowedControlTargets = make([]bundle.ControlTarget, 0)
	if strings.TrimSpace(rawControls) != "" {
		_ = json.Unmarshal([]byte(rawControls), &sc.AllowedControlTargets)
	}
	if t, err := sqlcompat.ParseTime(rawSourceUpdatedAt); err == nil {
		sc.SourceUpdatedAt = t
	}
	if t, err := sqlcompat.ParseTime(rawImportedAt); err == nil {
		sc.ImportedAt = t
	}
	return &sc, nil
}

// GetScene returns a full RuntimeScene snapshot by ID.
func (s *Store) GetScene(ctx context.Context, id string) (*RuntimeScene, error) {
	return s.GetSceneQ(ctx, s.db, id)
}

// GetSceneQ returns a full RuntimeScene snapshot using q (*sql.DB or *sql.Tx).
func (s *Store) GetSceneQ(ctx context.Context, q QueryExec, id string) (*RuntimeScene, error) {
	row := q.QueryRowContext(ctx, "SELECT "+sceneFullCols+" FROM runtime_scene WHERE id = ?", id)
	sc, err := scanRuntimeSceneFull(row)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, response.ErrNotFound("运行态场景不存在")
	}
	return sc, err
}

// ListAllScenesFull loads all scenes with snapshots for populating RuntimeCache on startup/reload.
func (s *Store) ListAllScenesFull(ctx context.Context) ([]*RuntimeScene, error) {
	rows, err := s.db.QueryContext(ctx, "SELECT "+sceneFullCols+" FROM runtime_scene ORDER BY imported_at DESC")
	if err != nil {
		return nil, err
	}
	defer func() { _ = rows.Close() }()
	out := make([]*RuntimeScene, 0)
	for rows.Next() {
		sc, scanErr := scanRuntimeSceneFull(rows)
		if scanErr != nil {
			return nil, scanErr
		}
		out = append(out, sc)
	}
	return out, rows.Err()
}

// ListScenes queries paginated slim scene items for the admin console.
func (s *Store) ListScenes(ctx context.Context, q SceneListQuery) ([]*SceneListItem, int64, error) {
	q.NormalizeOrAll()
	var where []string
	var args []any

	if cat := strings.TrimSpace(q.Category); cat != "" {
		where = append(where, "category = ?")
		args = append(args, cat)
	}
	if st := strings.TrimSpace(q.Status); st != "" {
		where = append(where, "status = ?")
		args = append(args, st)
	}
	if kw := strings.TrimSpace(q.Keyword); kw != "" {
		like := "%" + kw + "%"
		where = append(where, "(name LIKE ? OR description LIKE ? OR id LIKE ?)")
		args = append(args, like, like, like)
	}

	cond := ""
	if len(where) > 0 {
		cond = " WHERE " + strings.Join(where, " AND ")
	}

	var total int64
	if err := s.db.QueryRowContext(ctx, "SELECT COUNT(*) FROM runtime_scene"+cond, args...).Scan(&total); err != nil {
		return nil, 0, err
	}
	if total == 0 {
		return []*SceneListItem{}, 0, nil
	}

	sqlStr := `SELECT ` + sceneSummaryCols + `,
		(SELECT COUNT(*) FROM runtime_publish_link l WHERE l.scene_id = runtime_scene.id) AS link_cnt,
		(SELECT COUNT(*) FROM runtime_scene_dep d WHERE d.dep_type = 'scene' AND d.dep_id = runtime_scene.id) AS ref_by_cnt,
		(SELECT COUNT(*) FROM runtime_scene_dep d WHERE d.scene_id = runtime_scene.id AND d.dep_type = 'datasource') AS ds_cnt
		FROM runtime_scene` + cond + ` ORDER BY imported_at DESC, id DESC`
	listArgs := append([]any{}, args...)
	if !q.IsAll() {
		sqlStr += " LIMIT ? OFFSET ?"
		listArgs = append(listArgs, q.Limit(), q.Offset())
	}

	rows, err := s.db.QueryContext(ctx, sqlStr, listArgs...)
	if err != nil {
		return nil, 0, err
	}
	defer func() { _ = rows.Close() }()

	items := make([]*SceneListItem, 0)
	for rows.Next() {
		var (
			item                            SceneListItem
			rawRefs                         string
			rawSourceUpdatedAt, rawImported any
		)
		if err := rows.Scan(
			&item.ID, &item.Category, &item.Name, &item.Description, &item.Mode, &item.NodeCount,
			&item.ReleaseVersion, &item.ReleaseNote, &item.PackageID, &item.ThumbnailURL,
			&rawRefs, &item.Status, &rawSourceUpdatedAt, &item.ImportedBy, &rawImported,
			&item.LinkCount, &item.ReferencedByCount, &item.DatasourceCount,
		); err != nil {
			return nil, 0, err
		}
		item.ReferencedSceneIDs = make([]string, 0)
		if strings.TrimSpace(rawRefs) != "" {
			_ = json.Unmarshal([]byte(rawRefs), &item.ReferencedSceneIDs)
		}
		if t, err := sqlcompat.ParseTime(rawSourceUpdatedAt); err == nil {
			item.SourceUpdatedAt = t
		}
		if t, err := sqlcompat.ParseTime(rawImported); err == nil {
			item.ImportedAt = t
		}
		items = append(items, &item)
	}
	return items, total, rows.Err()
}

// UpsertSceneQ inserts or updates a RuntimeScene row inside an active transaction/connection.
func (s *Store) UpsertSceneQ(ctx context.Context, q QueryExec, sc *RuntimeScene) error {
	resourcesBytes, err := json.Marshal(nonNilSlice(sc.ResourcesJSON))
	if err != nil {
		return err
	}
	refsBytes, err := json.Marshal(nonNilSlice(sc.ReferencedSceneIDs))
	if err != nil {
		return err
	}
	datasetsBytes, err := json.Marshal(nonNilSlice(sc.AllowedDatasetIDs))
	if err != nil {
		return err
	}
	controlsBytes, err := json.Marshal(nonNilSlice(sc.AllowedControlTargets))
	if err != nil {
		return err
	}
	sceneBytes := sc.SceneJSON
	if len(sceneBytes) == 0 {
		sceneBytes = json.RawMessage(`{}`)
	}
	if sc.ImportedAt.IsZero() {
		sc.ImportedAt = time.Now().UTC()
	}
	if sc.SourceUpdatedAt.IsZero() {
		sc.SourceUpdatedAt = sc.ImportedAt
	}

	var stmt string
	if s.dialect == migrate.DialectMySQL {
		stmt = `INSERT INTO runtime_scene (
			id, category, name, description, mode, node_count,
			release_version, release_note, package_id, thumbnail_url,
			scene_json, resources_json, referenced_scene_ids,
			allowed_dataset_ids, allowed_control_targets,
			status, source_updated_at, imported_by, imported_at
		) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
		ON DUPLICATE KEY UPDATE
			category = VALUES(category),
			name = VALUES(name),
			description = VALUES(description),
			mode = VALUES(mode),
			node_count = VALUES(node_count),
			release_version = VALUES(release_version),
			release_note = VALUES(release_note),
			package_id = VALUES(package_id),
			thumbnail_url = VALUES(thumbnail_url),
			scene_json = VALUES(scene_json),
			resources_json = VALUES(resources_json),
			referenced_scene_ids = VALUES(referenced_scene_ids),
			allowed_dataset_ids = VALUES(allowed_dataset_ids),
			allowed_control_targets = VALUES(allowed_control_targets),
			source_updated_at = VALUES(source_updated_at),
			imported_by = VALUES(imported_by),
			imported_at = VALUES(imported_at)`
	} else {
		stmt = `INSERT INTO runtime_scene (
			id, category, name, description, mode, node_count,
			release_version, release_note, package_id, thumbnail_url,
			scene_json, resources_json, referenced_scene_ids,
			allowed_dataset_ids, allowed_control_targets,
			status, source_updated_at, imported_by, imported_at
		) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
		ON CONFLICT(id) DO UPDATE SET
			category = excluded.category,
			name = excluded.name,
			description = excluded.description,
			mode = excluded.mode,
			node_count = excluded.node_count,
			release_version = excluded.release_version,
			release_note = excluded.release_note,
			package_id = excluded.package_id,
			thumbnail_url = excluded.thumbnail_url,
			scene_json = excluded.scene_json,
			resources_json = excluded.resources_json,
			referenced_scene_ids = excluded.referenced_scene_ids,
			allowed_dataset_ids = excluded.allowed_dataset_ids,
			allowed_control_targets = excluded.allowed_control_targets,
			source_updated_at = excluded.source_updated_at,
			imported_by = excluded.imported_by,
			imported_at = excluded.imported_at`
	}

	_, err = q.ExecContext(
		ctx,
		stmt,
		sc.ID, sc.Category, sc.Name, sc.Description, sc.Mode, sc.NodeCount,
		sc.ReleaseVersion, sc.ReleaseNote, sc.PackageID, sc.ThumbnailURL,
		string(sceneBytes), string(resourcesBytes), string(refsBytes),
		string(datasetsBytes), string(controlsBytes),
		sc.Status, sc.SourceUpdatedAt.UTC(), sc.ImportedBy, sc.ImportedAt.UTC(),
	)
	return err
}

// UpdateSceneStatus toggles a runtime scene online (1) or offline (0).
func (s *Store) UpdateSceneStatus(ctx context.Context, id string, status int) error {
	res, err := s.db.ExecContext(ctx, "UPDATE runtime_scene SET status = ? WHERE id = ?", status, id)
	if err != nil {
		return err
	}
	if n, _ := res.RowsAffected(); n == 0 {
		// Check existence in case MySQL returned 0 affected rows for unchanged status.
		if _, getErr := s.GetScene(ctx, id); getErr != nil {
			return getErr
		}
	}
	return nil
}

// DeleteSceneQ deletes a runtime_scene row and its publish links inside q.
func (s *Store) DeleteSceneQ(ctx context.Context, q QueryExec, id string) error {
	if _, err := q.ExecContext(ctx, "DELETE FROM runtime_publish_link WHERE scene_id = ?", id); err != nil {
		return err
	}
	res, err := q.ExecContext(ctx, "DELETE FROM runtime_scene WHERE id = ?", id)
	if err != nil {
		return err
	}
	if n, _ := res.RowsAffected(); n == 0 {
		return response.ErrNotFound("运行态场景不存在")
	}
	return nil
}

func nonNilSlice[T any](in []T) []T {
	if in == nil {
		return []T{}
	}
	return in
}
