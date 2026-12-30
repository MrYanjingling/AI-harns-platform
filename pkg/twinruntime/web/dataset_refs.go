package web

import (
	"context"
	"database/sql"

	"harns-platform/pkg/twinruntime/store"
)

type runtimeDatasetSceneRefProvider struct {
	db *sql.DB
}

func (p runtimeDatasetSceneRefProvider) ListDatasetSceneNames(ctx context.Context, datasetID string) ([]string, error) {
	rows, err := p.db.QueryContext(
		ctx,
		`SELECT COALESCE(rs.name, d.scene_id)
		 FROM runtime_scene_dep d
		 LEFT JOIN runtime_scene rs ON rs.id = d.scene_id
		 WHERE d.dep_type = ? AND d.dep_id = ?
		 ORDER BY d.scene_id`,
		store.DepTypeDataset,
		datasetID,
	)
	if err != nil {
		return nil, err
	}
	defer func() { _ = rows.Close() }()
	names := make([]string, 0)
	for rows.Next() {
		var name string
		if err := rows.Scan(&name); err != nil {
			return nil, err
		}
		names = append(names, name)
	}
	return names, rows.Err()
}
