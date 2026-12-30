package store

import (
	"context"
	"crypto/rand"
	"database/sql"
	"encoding/hex"
	"errors"
	"fmt"
	"time"

	"harns-platform/pkg/twin/sqlcompat"
	"harns-platform/pkg/utils/uuidutil"
)

const defaultRuntimeName = "harns-twin-runtime"

// RuntimeMeta is the singleton runtime identity persisted in runtime_meta.
type RuntimeMeta struct {
	ID       string    `json:"id"`
	Name     string    `json:"name"`
	Secret   string    `json:"secret"`
	Version  string    `json:"version"`
	InitTime time.Time `json:"initTime"`
	ModTime  time.Time `json:"modTime"`
}

func randomSecret() (string, error) {
	buf := make([]byte, 32)
	if _, err := rand.Read(buf); err != nil {
		return "", err
	}
	return hex.EncodeToString(buf), nil
}

func scanRuntimeMeta(scanner interface{ Scan(dest ...any) error }) (*RuntimeMeta, error) {
	var (
		meta            RuntimeMeta
		rawInit, rawMod any
	)
	if err := scanner.Scan(&meta.ID, &meta.Name, &meta.Secret, &meta.Version, &rawInit, &rawMod); err != nil {
		return nil, err
	}
	if t, err := sqlcompat.ParseTime(rawInit); err == nil {
		meta.InitTime = t
	}
	if t, err := sqlcompat.ParseTime(rawMod); err == nil {
		meta.ModTime = t
	}
	return &meta, nil
}

func (s *Store) GetRuntimeMeta(ctx context.Context) (*RuntimeMeta, error) {
	return scanRuntimeMeta(s.db.QueryRowContext(ctx,
		`SELECT id, name, secret, version, init_time, mod_time FROM runtime_meta WHERE singleton = 1`))
}

func (s *Store) createRuntimeMeta(ctx context.Context, meta *RuntimeMeta) error {
	_, err := s.db.ExecContext(ctx,
		`INSERT INTO runtime_meta (singleton, id, name, secret, version, init_time, mod_time)
		 VALUES (1, ?, ?, ?, ?, ?, ?)`,
		meta.ID, meta.Name, meta.Secret, meta.Version, meta.InitTime, meta.ModTime)
	return err
}

func (s *Store) updateRuntimeMeta(ctx context.Context, meta *RuntimeMeta) error {
	_, err := s.db.ExecContext(ctx,
		`UPDATE runtime_meta SET id = ?, name = ?, secret = ?, version = ?, init_time = ?, mod_time = ? WHERE singleton = 1`,
		meta.ID, meta.Name, meta.Secret, meta.Version, meta.InitTime, meta.ModTime)
	return err
}

// LoadOrCreateRuntimeMeta loads the persisted runtime identity, creating a
// fresh generated identity on first start.
func (s *Store) LoadOrCreateRuntimeMeta(ctx context.Context) (*RuntimeMeta, error) {
	now := time.Now().UTC()

	meta, err := s.GetRuntimeMeta(ctx)
	if errors.Is(err, sql.ErrNoRows) {
		secret, err := randomSecret()
		if err != nil {
			return nil, fmt.Errorf("generate runtime secret: %w", err)
		}
		meta = &RuntimeMeta{
			ID:       uuidutil.UUID(),
			Name:     defaultRuntimeName,
			Secret:   secret,
			Version:  uuidutil.UUID(),
			InitTime: now,
			ModTime:  now,
		}
		if err := s.createRuntimeMeta(ctx, meta); err != nil {
			return nil, err
		}
		return meta, nil
	}
	if err != nil {
		return nil, err
	}

	if meta.ID == "" {
		meta.ID = uuidutil.UUID()
	}
	if meta.Name == "" {
		meta.Name = defaultRuntimeName
	}
	if meta.Version == "" {
		meta.Version = uuidutil.UUID()
	}
	if meta.Secret == "" {
		secret, err := randomSecret()
		if err != nil {
			return nil, fmt.Errorf("generate runtime secret: %w", err)
		}
		meta.Secret = secret
	}
	if meta.InitTime.IsZero() {
		meta.InitTime = now
	}
	meta.ModTime = now
	if err := s.updateRuntimeMeta(ctx, meta); err != nil {
		return nil, err
	}
	return meta, nil
}
