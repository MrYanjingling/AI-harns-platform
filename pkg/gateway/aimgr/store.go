package aimgr

import (
	"context"
	"database/sql"
	"fmt"
	"time"
)

const schemaSQL = `
CREATE TABLE IF NOT EXISTS ai_settings (
    singleton          INTEGER PRIMARY KEY CHECK (singleton = 1),
    assistant_enabled  INTEGER NOT NULL DEFAULT 0,
    vision_enabled     INTEGER NOT NULL DEFAULT 0,
    mcp_enabled        INTEGER NOT NULL DEFAULT 0,
    name               TEXT NOT NULL DEFAULT '',
    remark             TEXT NOT NULL DEFAULT '',
    model              TEXT NOT NULL DEFAULT '',
    endpoint_url       TEXT NOT NULL DEFAULT '',
    api_key_cipher     BLOB,
    mcp_token          TEXT NOT NULL DEFAULT '',
    image_model        TEXT NOT NULL DEFAULT '',
    image_endpoint_url TEXT NOT NULL DEFAULT '',
    image_api_key_cipher BLOB,
    updated_time       TEXT NOT NULL,
    CHECK (assistant_enabled IN (0, 1)),
    CHECK (vision_enabled IN (0, 1)),
    CHECK (mcp_enabled IN (0, 1))
);
`

// Store persists AI settings in SQLite.
type Store struct {
	db    *sql.DB
	codec *codec
}

// NewStore creates an AI configuration store.
func NewStore(db *sql.DB, secret string) (*Store, error) {
	c, err := newCodec(secret)
	if err != nil {
		return nil, err
	}
	return &Store{db: db, codec: c}, nil
}

// Initialize creates AI tables and default settings.
func (s *Store) Initialize(ctx context.Context) error {
	if s == nil || s.db == nil {
		return fmt.Errorf("ai store database is nil")
	}
	if _, err := s.db.ExecContext(ctx, schemaSQL); err != nil {
		return err
	}
	if err := s.ensureColumns(ctx); err != nil {
		return err
	}
	now := formatTime(time.Now().UTC())
	_, err := s.db.ExecContext(ctx,
		`INSERT OR IGNORE INTO ai_settings
		 (singleton, assistant_enabled, vision_enabled, mcp_enabled, name, remark, model, endpoint_url, api_key_cipher, mcp_token,
		  image_model, image_endpoint_url, image_api_key_cipher, updated_time)
		 VALUES (1, 0, 0, 0, '', '', '', '', NULL, '', '', '', NULL, ?)`, now)
	return err
}

func (s *Store) ensureColumns(ctx context.Context) error {
	rows, err := s.db.QueryContext(ctx, `PRAGMA table_info(ai_settings)`)
	if err != nil {
		return err
	}
	defer rows.Close()
	existing := make(map[string]struct{})
	for rows.Next() {
		var (
			cid       int
			name      string
			columnTyp string
			notNull   int
			defaultV  sql.NullString
			pk        int
		)
		if err := rows.Scan(&cid, &name, &columnTyp, &notNull, &defaultV, &pk); err != nil {
			return err
		}
		existing[name] = struct{}{}
	}
	if err := rows.Err(); err != nil {
		return err
	}
	columns := []struct {
		name       string
		definition string
	}{
		{name: "vision_enabled", definition: "INTEGER NOT NULL DEFAULT 0"},
		{name: "image_model", definition: "TEXT NOT NULL DEFAULT ''"},
		{name: "image_endpoint_url", definition: "TEXT NOT NULL DEFAULT ''"},
		{name: "image_api_key_cipher", definition: "BLOB"},
	}
	for _, column := range columns {
		if _, ok := existing[column.name]; ok {
			continue
		}
		if _, err := s.db.ExecContext(ctx,
			fmt.Sprintf(`ALTER TABLE ai_settings ADD COLUMN %s %s`, column.name, column.definition)); err != nil {
			return err
		}
	}
	return nil
}

// GetSettings returns the AI configuration.
func (s *Store) GetSettings(ctx context.Context) (*Settings, error) {
	var (
		item                Settings
		assistant, vision   int
		mcp                 int
		cipher, imageCipher []byte
		updatedTime         string
	)
	err := s.db.QueryRowContext(ctx,
		`SELECT assistant_enabled, vision_enabled, mcp_enabled, name, remark, model, endpoint_url, api_key_cipher, mcp_token,
		        image_model, image_endpoint_url, image_api_key_cipher, updated_time
		 FROM ai_settings WHERE singleton = 1`).Scan(
		&assistant, &vision, &mcp, &item.Name, &item.Remark, &item.Model, &item.EndpointURL, &cipher, &item.MCPToken,
		&item.ImageModel, &item.ImageEndpointURL, &imageCipher, &updatedTime)
	if err != nil {
		return nil, err
	}
	item.AssistantEnabled = assistant == 1
	item.VisionEnabled = vision == 1
	item.MCPEnabled = mcp == 1
	item.APIKey, err = s.codec.decryptString(cipher)
	if err != nil {
		return nil, err
	}
	item.ImageAPIKey, err = s.codec.decryptString(imageCipher)
	if err != nil {
		return nil, err
	}
	item.UpdatedTime, err = parseTime(updatedTime)
	if err != nil {
		return nil, err
	}
	return &item, nil
}

// UpdateSettings updates the AI configuration.
func (s *Store) UpdateSettings(ctx context.Context, item *Settings) error {
	if item == nil {
		return fmt.Errorf("ai settings is nil")
	}
	now := time.Now().UTC()
	item.UpdatedTime = now
	cipherText, err := s.codec.encryptString(item.APIKey)
	if err != nil {
		return err
	}
	imageCipherText, err := s.codec.encryptString(item.ImageAPIKey)
	if err != nil {
		return err
	}
	res, err := s.db.ExecContext(ctx,
		`UPDATE ai_settings
		 SET assistant_enabled = ?, vision_enabled = ?, mcp_enabled = ?, name = ?, remark = ?, model = ?, endpoint_url = ?,
		     api_key_cipher = ?, mcp_token = ?, image_model = ?, image_endpoint_url = ?,
		     image_api_key_cipher = ?, updated_time = ?
		 WHERE singleton = 1`,
		boolInt(item.AssistantEnabled), boolInt(item.VisionEnabled), boolInt(item.MCPEnabled),
		item.Name, item.Remark, item.Model, item.EndpointURL, cipherText, item.MCPToken,
		item.ImageModel, item.ImageEndpointURL, imageCipherText, formatTime(now))
	if err != nil {
		return err
	}
	affected, err := res.RowsAffected()
	if err != nil {
		return err
	}
	if affected == 0 {
		return sql.ErrNoRows
	}
	return nil
}

func formatTime(value time.Time) string {
	return value.UTC().Format(time.RFC3339Nano)
}

func parseTime(value string) (time.Time, error) {
	return time.Parse(time.RFC3339Nano, value)
}

func boolInt(value bool) int {
	if value {
		return 1
	}
	return 0
}
