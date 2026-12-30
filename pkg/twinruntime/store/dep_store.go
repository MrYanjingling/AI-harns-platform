package store

import (
	"context"
	"strings"
)

// ReplaceSceneDepsQ atomically replaces all outgoing dependencies of sceneID inside q.
func (s *Store) ReplaceSceneDepsQ(ctx context.Context, q QueryExec, sceneID string, deps []SceneDependency) error {
	if _, err := q.ExecContext(ctx, "DELETE FROM runtime_scene_dep WHERE scene_id = ?", sceneID); err != nil {
		return err
	}
	seen := make(map[string]struct{}, len(deps))
	for _, d := range deps {
		depType := strings.TrimSpace(d.DepType)
		depID := strings.TrimSpace(d.DepID)
		if depType == "" || depID == "" {
			continue
		}
		key := depType + "|" + depID
		if _, dup := seen[key]; dup {
			continue
		}
		seen[key] = struct{}{}
		if _, err := q.ExecContext(
			ctx,
			"INSERT INTO runtime_scene_dep (scene_id, dep_type, dep_id) VALUES (?, ?, ?)",
			sceneID, depType, depID,
		); err != nil {
			return err
		}
	}
	return nil
}

// ListSceneDepsQ returns all dependencies owned by sceneID.
func (s *Store) ListSceneDepsQ(ctx context.Context, q QueryExec, sceneID string) ([]SceneDependency, error) {
	rows, err := q.QueryContext(
		ctx,
		"SELECT scene_id, dep_type, dep_id FROM runtime_scene_dep WHERE scene_id = ? ORDER BY dep_type, dep_id",
		sceneID,
	)
	if err != nil {
		return nil, err
	}
	defer func() { _ = rows.Close() }()
	out := make([]SceneDependency, 0)
	for rows.Next() {
		var d SceneDependency
		if err := rows.Scan(&d.SceneID, &d.DepType, &d.DepID); err != nil {
			return nil, err
		}
		out = append(out, d)
	}
	return out, rows.Err()
}

// DeleteSceneDepsQ removes all dependency edges owned by sceneID.
func (s *Store) DeleteSceneDepsQ(ctx context.Context, q QueryExec, sceneID string) error {
	_, err := q.ExecContext(ctx, "DELETE FROM runtime_scene_dep WHERE scene_id = ?", sceneID)
	return err
}

// CountTargetRefsQ counts how many scenes currently reference (depType, depID).
func (s *Store) CountTargetRefsQ(ctx context.Context, q QueryExec, depType, depID string) (int64, error) {
	var cnt int64
	err := q.QueryRowContext(
		ctx,
		"SELECT COUNT(*) FROM runtime_scene_dep WHERE dep_type = ? AND dep_id = ?",
		depType, depID,
	).Scan(&cnt)
	return cnt, err
}

// ListReferencingScenesQ lists scenes (id + name) that reference targetSceneID via `dep_type = 'scene'`.
func (s *Store) ListReferencingScenesQ(ctx context.Context, q QueryExec, targetSceneID string) ([]string, error) {
	rows, err := q.QueryContext(
		ctx,
		`SELECT d.scene_id, COALESCE(rs.name, d.scene_id)
		 FROM runtime_scene_dep d
		 LEFT JOIN runtime_scene rs ON rs.id = d.scene_id
		 WHERE d.dep_type = 'scene' AND d.dep_id = ? AND d.scene_id <> ?
		 ORDER BY d.scene_id`,
		targetSceneID, targetSceneID,
	)
	if err != nil {
		return nil, err
	}
	defer func() { _ = rows.Close() }()
	out := make([]string, 0)
	for rows.Next() {
		var id, name string
		if err := rows.Scan(&id, &name); err != nil {
			return nil, err
		}
		if name != "" && name != id {
			out = append(out, name+" ("+id+")")
		} else {
			out = append(out, id)
		}
	}
	return out, rows.Err()
}
