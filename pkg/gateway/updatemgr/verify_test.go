package updatemgr

import (
	"context"
	"path/filepath"
	"testing"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"

	"harns-platform/pkg/gateway/sqlite"
)

func TestIsNewerVersion(t *testing.T) {
	newer, err := isNewerVersion("3.1.1", "3.1.0")
	require.NoError(t, err)
	assert.True(t, newer)

	newer, err = isNewerVersion("3.1.0", "3.1.0")
	require.NoError(t, err)
	assert.False(t, newer)

	newer, err = isNewerVersion("3.0.9", "3.1.0")
	require.NoError(t, err)
	assert.False(t, newer)

	_, err = isNewerVersion("invalid", "3.1.0")
	require.Error(t, err)
}

func TestValidateDownloadURL(t *testing.T) {
	allowed := []string{"minio.internal:9000"}
	_, err := validateDownloadURL("http://minio.internal:9000/a.zip", allowed, false)
	require.Error(t, err)
	_, err = validateDownloadURL("http://minio.internal:9000/a.zip", allowed, true)
	require.NoError(t, err)
	_, err = validateDownloadURL("https://minio.internal:9000/a.zip", allowed, false)
	require.NoError(t, err)
	_, err = validateDownloadURL("https://example.com/a.zip", allowed, false)
	require.Error(t, err)
}

func TestStateStoreRoundTrip(t *testing.T) {
	db, err := sqlite.Open(filepath.Join(t.TempDir(), "gateway.db"))
	require.NoError(t, err)
	defer db.Close()

	ctx := context.Background()
	store := newStateStore(db)
	require.NoError(t, store.Initialize(ctx))

	want := Installed{ReleaseVersion: "3.1.0", BackendVersion: "3.1.0", BackendSHA256: "abc"}
	task := &Task{TaskID: "task-1", State: StateReady, RestartRequired: true, Progress: 100}
	require.NoError(t, store.SaveInstalled(ctx, want))
	require.NoError(t, store.SaveTask(ctx, task))

	got, err := store.Load(ctx)
	require.NoError(t, err)
	assert.Equal(t, want, got.Installed)
	require.NotNil(t, got.Task)
	assert.Equal(t, "task-1", got.Task.TaskID)
	assert.Equal(t, StateReady, got.Task.State)
	assert.True(t, got.Task.RestartRequired)

	require.NoError(t, store.SaveTask(ctx, nil))
	cleared, err := store.Load(ctx)
	require.NoError(t, err)
	assert.Nil(t, cleared.Task)
}
