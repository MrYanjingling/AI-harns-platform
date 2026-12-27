package aimgr

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"time"
)

// Store persists AI settings in MySQL.
type Store struct {
	db    *sql.DB
	codec *codec
}

func NewStore(db *sql.DB, secret string) (*Store, error) {
	c, err := newCodec(secret)
	if err != nil {
		return nil, err
	}
	return &Store{db: db, codec: c}, nil
}

func (s *Store) ensureRow(ctx context.Context) error {
	_, err := s.db.ExecContext(ctx, `INSERT IGNORE INTO ai_settings (id) VALUES (?)`, settingsID)
	return err
}

const selectSettingsColumns = `assistant_enabled, vision_enabled, mcp_enabled,
 name, remark, model, endpoint_url, api_key_cipher, mcp_token,
 image_model, image_endpoint_url, image_api_key_cipher, updated_time`

func (s *Store) GetSettings(ctx context.Context) (*Settings, error) {
	query := func() (*Settings, error) {
		var (
			item                 Settings
			assistant, vision    int
			mcp                  int
			apiCipher, imgCipher []byte
			updatedTime          time.Time
		)
		err := s.db.QueryRowContext(ctx,
			`SELECT `+selectSettingsColumns+` FROM ai_settings WHERE id = ?`, settingsID).Scan(
			&assistant, &vision, &mcp,
			&item.Name, &item.Remark, &item.Model, &item.EndpointURL, &apiCipher, &item.MCPToken,
			&item.ImageModel, &item.ImageEndpointURL, &imgCipher, &updatedTime,
		)
		if err != nil {
			return nil, err
		}
		item.AssistantEnabled = assistant == 1
		item.VisionEnabled = vision == 1
		item.MCPEnabled = mcp == 1
		apiKey, err := s.codec.decryptString(apiCipher)
		if err != nil {
			return nil, err
		}
		imageKey, err := s.codec.decryptString(imgCipher)
		if err != nil {
			return nil, err
		}
		item.APIKey = apiKey
		item.ImageAPIKey = imageKey
		item.UpdatedTime = updatedTime
		return &item, nil
	}
	item, err := query()
	if errors.Is(err, sql.ErrNoRows) {
		if ensureErr := s.ensureRow(ctx); ensureErr != nil {
			return nil, ensureErr
		}
		item, err = query()
	}
	if err != nil {
		return nil, err
	}
	return item, nil
}

func (s *Store) UpdateSettings(ctx context.Context, item *Settings) error {
	if item == nil {
		return fmt.Errorf("ai settings is nil")
	}
	now := time.Now()
	apiCipher, err := s.codec.encryptString(item.APIKey)
	if err != nil {
		return err
	}
	imgCipher, err := s.codec.encryptString(item.ImageAPIKey)
	if err != nil {
		return err
	}
	updateSQL := `UPDATE ai_settings
		 SET version = version + 1, assistant_enabled = ?, vision_enabled = ?, mcp_enabled = ?,
		     name = ?, remark = ?, model = ?, endpoint_url = ?, api_key_cipher = ?, mcp_token = ?,
		     image_model = ?, image_endpoint_url = ?, image_api_key_cipher = ?,
		     updated_time = ?
		 WHERE id = ?`
	args := []any{
		boolInt(item.AssistantEnabled), boolInt(item.VisionEnabled), boolInt(item.MCPEnabled),
		item.Name, item.Remark, item.Model, item.EndpointURL, apiCipher, item.MCPToken,
		item.ImageModel, item.ImageEndpointURL, imgCipher,
		now, settingsID,
	}
	res, err := s.db.ExecContext(ctx, updateSQL, args...)
	if err != nil {
		return err
	}
	affected, err := res.RowsAffected()
	if err != nil {
		return err
	}
	if affected == 0 {
		if ensureErr := s.ensureRow(ctx); ensureErr != nil {
			return ensureErr
		}
		if _, err := s.db.ExecContext(ctx, updateSQL, args...); err != nil {
			return err
		}
	}
	item.UpdatedTime = now
	return nil
}

func boolInt(value bool) int {
	if value {
		return 1
	}
	return 0
}
