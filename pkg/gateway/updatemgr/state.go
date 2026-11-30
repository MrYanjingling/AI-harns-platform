package updatemgr

import (
	"context"
	"database/sql"
	"fmt"
	"time"
)

const (
	otaInstalledTableSQL = `
CREATE TABLE IF NOT EXISTS ota_installed (
    singleton        INTEGER PRIMARY KEY CHECK (singleton = 1),
    release_version  TEXT NOT NULL DEFAULT '',
    backend_version  TEXT NOT NULL DEFAULT '',
    backend_sha256   TEXT NOT NULL DEFAULT '',
    frontend_version TEXT NOT NULL DEFAULT '',
    frontend_sha256  TEXT NOT NULL DEFAULT ''
);
`
	otaTaskTableSQL = `
CREATE TABLE IF NOT EXISTS ota_task (
    singleton        INTEGER PRIMARY KEY CHECK (singleton = 1),
    task_id          TEXT NOT NULL DEFAULT '',
    manifest_url     TEXT NOT NULL DEFAULT '',
    state            TEXT NOT NULL DEFAULT '',
    release_version  TEXT NOT NULL DEFAULT '',
    backend_version  TEXT NOT NULL DEFAULT '',
    frontend_version TEXT NOT NULL DEFAULT '',
    backend_sha256   TEXT NOT NULL DEFAULT '',
    frontend_sha256  TEXT NOT NULL DEFAULT '',
    restart_required INTEGER NOT NULL DEFAULT 0,
    progress         INTEGER NOT NULL DEFAULT 0,
    error_code       TEXT NOT NULL DEFAULT '',
    message          TEXT NOT NULL DEFAULT '',
    updated_time     TEXT NOT NULL DEFAULT ''
);
`
)

// stateStore persists the installed release and the single current OTA task.
type stateStore struct {
	db *sql.DB
}

func newStateStore(db *sql.DB) *stateStore {
	return &stateStore{db: db}
}

func (s *stateStore) Initialize(ctx context.Context) error {
	if s == nil || s.db == nil {
		return fmt.Errorf("OTA state store database is nil")
	}
	if _, err := s.db.ExecContext(ctx, otaInstalledTableSQL); err != nil {
		return err
	}
	if _, err := s.db.ExecContext(ctx, otaTaskTableSQL); err != nil {
		return err
	}
	if _, err := s.db.ExecContext(ctx, `INSERT OR IGNORE INTO ota_installed (singleton) VALUES (1)`); err != nil {
		return err
	}
	_, err := s.db.ExecContext(ctx, `INSERT OR IGNORE INTO ota_task (singleton) VALUES (1)`)
	return err
}

func (s *stateStore) Load(ctx context.Context) (*State, error) {
	installed, err := s.loadInstalled(ctx)
	if err != nil {
		return nil, err
	}
	task, err := s.loadTask(ctx)
	if err != nil {
		return nil, err
	}
	return &State{Installed: installed, Task: task}, nil
}

func (s *stateStore) loadInstalled(ctx context.Context) (Installed, error) {
	var item Installed
	err := s.db.QueryRowContext(ctx,
		`SELECT release_version, backend_version, backend_sha256, frontend_version, frontend_sha256
		 FROM ota_installed WHERE singleton = 1`).Scan(
		&item.ReleaseVersion, &item.BackendVersion, &item.BackendSHA256,
		&item.FrontendVersion, &item.FrontendSHA256)
	if err != nil {
		return Installed{}, err
	}
	return item, nil
}

func (s *stateStore) loadTask(ctx context.Context) (*Task, error) {
	var (
		item      Task
		restart   int
		updatedAt string
	)
	err := s.db.QueryRowContext(ctx,
		`SELECT task_id, manifest_url, state, release_version, backend_version, frontend_version,
		        backend_sha256, frontend_sha256, restart_required, progress, error_code, message, updated_time
		 FROM ota_task WHERE singleton = 1`).Scan(
		&item.TaskID, &item.ManifestURL, &item.State, &item.ReleaseVersion, &item.BackendVersion,
		&item.FrontendVersion, &item.BackendSHA256, &item.FrontendSHA256, &restart,
		&item.Progress, &item.ErrorCode, &item.Message, &updatedAt)
	if err != nil {
		return nil, err
	}
	if item.TaskID == "" {
		return nil, nil
	}
	item.RestartRequired = restart == 1
	if updatedAt != "" {
		if parsed, err := time.Parse(time.RFC3339Nano, updatedAt); err == nil {
			item.UpdatedAt = parsed
		}
	}
	return &item, nil
}

func (s *stateStore) SaveInstalled(ctx context.Context, item Installed) error {
	_, err := s.db.ExecContext(ctx,
		`UPDATE ota_installed
		 SET release_version = ?, backend_version = ?, backend_sha256 = ?, frontend_version = ?, frontend_sha256 = ?
		 WHERE singleton = 1`,
		item.ReleaseVersion, item.BackendVersion, item.BackendSHA256, item.FrontendVersion, item.FrontendSHA256)
	return err
}

func (s *stateStore) SaveTask(ctx context.Context, task *Task) error {
	if task == nil || task.TaskID == "" {
		_, err := s.db.ExecContext(ctx,
			`UPDATE ota_task
			 SET task_id = '', manifest_url = '', state = '', release_version = '', backend_version = '',
			     frontend_version = '', backend_sha256 = '', frontend_sha256 = '',
			     restart_required = 0, progress = 0, error_code = '', message = '', updated_time = ''
			 WHERE singleton = 1`)
		return err
	}
	_, err := s.db.ExecContext(ctx,
		`UPDATE ota_task
		 SET task_id = ?, manifest_url = ?, state = ?, release_version = ?, backend_version = ?,
		     frontend_version = ?, backend_sha256 = ?, frontend_sha256 = ?,
		     restart_required = ?, progress = ?, error_code = ?, message = ?, updated_time = ?
		 WHERE singleton = 1`,
		task.TaskID, task.ManifestURL, task.State, task.ReleaseVersion, task.BackendVersion,
		task.FrontendVersion, task.BackendSHA256, task.FrontendSHA256,
		boolInt(task.RestartRequired), task.Progress, task.ErrorCode, task.Message,
		formatSettingsTime(task.UpdatedAt))
	return err
}

func cloneState(state *State) *State {
	if state == nil {
		return &State{}
	}
	out := *state
	if state.Task != nil {
		task := *state.Task
		out.Task = &task
	}
	return &out
}
