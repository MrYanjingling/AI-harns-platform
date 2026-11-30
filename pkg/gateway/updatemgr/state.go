package updatemgr

import (
	"context"
	"database/sql"
	"fmt"
	"time"
)

const otaStateTableSQL = `
CREATE TABLE IF NOT EXISTS ota_state (
    singleton             INTEGER PRIMARY KEY CHECK (singleton = 1),
    release_version       TEXT NOT NULL DEFAULT '',
    backend_version       TEXT NOT NULL DEFAULT '',
    backend_sha256        TEXT NOT NULL DEFAULT '',
    frontend_version      TEXT NOT NULL DEFAULT '',
    frontend_sha256       TEXT NOT NULL DEFAULT '',
    task_id               TEXT NOT NULL DEFAULT '',
    manifest_url          TEXT NOT NULL DEFAULT '',
    task_state            TEXT NOT NULL DEFAULT '',
    task_release_version  TEXT NOT NULL DEFAULT '',
    task_backend_version  TEXT NOT NULL DEFAULT '',
    task_frontend_version TEXT NOT NULL DEFAULT '',
    task_backend_sha256   TEXT NOT NULL DEFAULT '',
    task_frontend_sha256  TEXT NOT NULL DEFAULT '',
    restart_required      INTEGER NOT NULL DEFAULT 0,
    progress              INTEGER NOT NULL DEFAULT 0,
    error_code            TEXT NOT NULL DEFAULT '',
    message               TEXT NOT NULL DEFAULT '',
    updated_time          TEXT NOT NULL DEFAULT ''
);
`

// stateStore persists the installed release and the single current OTA task in
// one singleton row.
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
	if _, err := s.db.ExecContext(ctx, otaStateTableSQL); err != nil {
		return err
	}
	_, err := s.db.ExecContext(ctx, `INSERT OR IGNORE INTO ota_state (singleton) VALUES (1)`)
	return err
}

func (s *stateStore) Load(ctx context.Context) (*State, error) {
	var (
		state     State
		taskID    string
		manifest  string
		taskState string
		taskRV    string
		taskBV    string
		taskFV    string
		taskBS    string
		taskFS    string
		restart   int
		progress  int
		errorCode string
		message   string
		updatedAt string
	)
	err := s.db.QueryRowContext(ctx,
		`SELECT release_version, backend_version, backend_sha256, frontend_version, frontend_sha256,
		        task_id, manifest_url, task_state, task_release_version, task_backend_version,
		        task_frontend_version, task_backend_sha256, task_frontend_sha256,
		        restart_required, progress, error_code, message, updated_time
		 FROM ota_state WHERE singleton = 1`).Scan(
		&state.Installed.ReleaseVersion, &state.Installed.BackendVersion, &state.Installed.BackendSHA256,
		&state.Installed.FrontendVersion, &state.Installed.FrontendSHA256,
		&taskID, &manifest, &taskState, &taskRV, &taskBV, &taskFV, &taskBS, &taskFS,
		&restart, &progress, &errorCode, &message, &updatedAt)
	if err != nil {
		return nil, err
	}
	if taskID != "" {
		state.Task = &Task{
			TaskID:          taskID,
			ManifestURL:     manifest,
			State:           taskState,
			ReleaseVersion:  taskRV,
			BackendVersion:  taskBV,
			FrontendVersion: taskFV,
			BackendSHA256:   taskBS,
			FrontendSHA256:  taskFS,
			RestartRequired: restart == 1,
			Progress:        progress,
			ErrorCode:       errorCode,
			Message:         message,
		}
		if updatedAt != "" {
			if parsed, err := time.Parse(time.RFC3339Nano, updatedAt); err == nil {
				state.Task.UpdatedAt = parsed
			}
		}
	}
	return &state, nil
}

func (s *stateStore) Save(ctx context.Context, state *State) error {
	if state == nil {
		state = &State{}
	}
	var (
		taskID    string
		manifest  string
		taskState string
		taskRV    string
		taskBV    string
		taskFV    string
		taskBS    string
		taskFS    string
		restart   int
		progress  int
		errorCode string
		message   string
		updatedAt string
	)
	if task := state.Task; task != nil && task.TaskID != "" {
		taskID = task.TaskID
		manifest = task.ManifestURL
		taskState = task.State
		taskRV = task.ReleaseVersion
		taskBV = task.BackendVersion
		taskFV = task.FrontendVersion
		taskBS = task.BackendSHA256
		taskFS = task.FrontendSHA256
		restart = boolInt(task.RestartRequired)
		progress = task.Progress
		errorCode = task.ErrorCode
		message = task.Message
		if !task.UpdatedAt.IsZero() {
			updatedAt = formatSettingsTime(task.UpdatedAt)
		}
	}
	_, err := s.db.ExecContext(ctx,
		`UPDATE ota_state
		 SET release_version = ?, backend_version = ?, backend_sha256 = ?, frontend_version = ?, frontend_sha256 = ?,
		     task_id = ?, manifest_url = ?, task_state = ?, task_release_version = ?, task_backend_version = ?,
		     task_frontend_version = ?, task_backend_sha256 = ?, task_frontend_sha256 = ?,
		     restart_required = ?, progress = ?, error_code = ?, message = ?, updated_time = ?
		 WHERE singleton = 1`,
		state.Installed.ReleaseVersion, state.Installed.BackendVersion, state.Installed.BackendSHA256,
		state.Installed.FrontendVersion, state.Installed.FrontendSHA256,
		taskID, manifest, taskState, taskRV, taskBV, taskFV, taskBS, taskFS,
		restart, progress, errorCode, message, updatedAt)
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
