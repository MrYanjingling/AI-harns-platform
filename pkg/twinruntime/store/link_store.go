package store

import (
	"context"
	"database/sql"
	"errors"
	"strings"
	"time"

	"harns-platform/pkg/twin/apis"
	"harns-platform/pkg/twin/apis/response"
	"harns-platform/pkg/twin/sqlcompat"
)

const linkSelectCols = `
	id, scene_id, name, publish_code, auth_mode, access_token,
	ip_whitelist, allow_control, expires_at, enabled, policy_version,
	visit_count, last_visit_at, last_visit_ip,
	created_by, updated_by, created_at, updated_at
`

func scanPublishLink(scanner interface{ Scan(dest ...any) error }) (*PublishLink, error) {
	var (
		l                                            PublishLink
		allowCtrl, enabled                           int
		rawExpires, rawLastVisit, rawCreated, rawUpd any
	)
	if err := scanner.Scan(
		&l.ID, &l.SceneID, &l.Name, &l.PublishCode, &l.AuthMode, &l.AccessToken,
		&l.IPWhitelist, &allowCtrl, &rawExpires, &enabled, &l.PolicyVersion,
		&l.VisitCount, &rawLastVisit, &l.LastVisitIP,
		&l.CreatedBy, &l.UpdatedBy, &rawCreated, &rawUpd,
	); err != nil {
		return nil, err
	}
	l.AllowControl = allowCtrl != 0
	l.Enabled = enabled != 0
	if t, err := sqlcompat.ParseNullTime(rawExpires); err == nil {
		l.ExpiresAt = t
	}
	if t, err := sqlcompat.ParseNullTime(rawLastVisit); err == nil {
		l.LastVisitAt = t
	}
	if t, err := sqlcompat.ParseTime(rawCreated); err == nil {
		l.CreatedAt = t
	}
	if t, err := sqlcompat.ParseTime(rawUpd); err == nil {
		l.UpdatedAt = t
	}
	return &l, nil
}

// ListLinksByScene lists all publish links configured for sceneID.
func (s *Store) ListLinksByScene(ctx context.Context, sceneID string) ([]*PublishLink, error) {
	rows, err := s.db.QueryContext(
		ctx,
		"SELECT "+linkSelectCols+" FROM runtime_publish_link WHERE scene_id = ? ORDER BY created_at DESC",
		sceneID,
	)
	if err != nil {
		return nil, err
	}
	defer func() { _ = rows.Close() }()
	out := make([]*PublishLink, 0)
	for rows.Next() {
		l, scanErr := scanPublishLink(rows)
		if scanErr != nil {
			return nil, scanErr
		}
		out = append(out, l)
	}
	return out, rows.Err()
}

// ListAllLinks loads all publish links across all scenes for RuntimeCache initialization.
func (s *Store) ListAllLinks(ctx context.Context) ([]*PublishLink, error) {
	rows, err := s.db.QueryContext(ctx, "SELECT "+linkSelectCols+" FROM runtime_publish_link")
	if err != nil {
		return nil, err
	}
	defer func() { _ = rows.Close() }()
	out := make([]*PublishLink, 0)
	for rows.Next() {
		l, scanErr := scanPublishLink(rows)
		if scanErr != nil {
			return nil, scanErr
		}
		out = append(out, l)
	}
	return out, rows.Err()
}

// GetLinkByID fetches one publish link by its ULID.
func (s *Store) GetLinkByID(ctx context.Context, linkID string) (*PublishLink, error) {
	row := s.db.QueryRowContext(ctx, "SELECT "+linkSelectCols+" FROM runtime_publish_link WHERE id = ?", linkID)
	l, err := scanPublishLink(row)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, response.ErrNotFound("发布链接不存在")
	}
	return l, err
}

// GetLinkByCode fetches one publish link by its URL publishCode.
func (s *Store) GetLinkByCode(ctx context.Context, publishCode string) (*PublishLink, error) {
	row := s.db.QueryRowContext(ctx, "SELECT "+linkSelectCols+" FROM runtime_publish_link WHERE publish_code = ?", publishCode)
	l, err := scanPublishLink(row)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, response.ErrNotFound("发布链接不存在")
	}
	return l, err
}

// CreateLink inserts a newly generated PublishLink.
func (s *Store) CreateLink(ctx context.Context, link *PublishLink) error {
	if strings.TrimSpace(link.ID) == "" {
		link.ID = apis.NewID()
	}
	if strings.TrimSpace(link.PublishCode) == "" {
		code, err := NewPublishCode()
		if err != nil {
			return err
		}
		link.PublishCode = code
	}
	if link.AuthMode == AuthModeAccessToken && strings.TrimSpace(link.AccessToken) == "" {
		tok, err := NewAccessToken()
		if err != nil {
			return err
		}
		link.AccessToken = tok
	} else if link.AuthMode != AuthModeAccessToken {
		link.AuthMode = AuthModePublic
		link.AccessToken = ""
	}
	now := time.Now().UTC()
	link.CreatedAt = now
	link.UpdatedAt = now
	if link.PolicyVersion <= 0 {
		link.PolicyVersion = 1
	}

	var expVal any
	if link.ExpiresAt != nil {
		expVal = link.ExpiresAt.UTC()
	}
	_, err := s.db.ExecContext(
		ctx,
		`INSERT INTO runtime_publish_link (
			id, scene_id, name, publish_code, auth_mode, access_token,
			ip_whitelist, allow_control, expires_at, enabled, policy_version,
			visit_count, last_visit_at, last_visit_ip,
			created_by, updated_by, created_at, updated_at
		) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, NULL, '', ?, ?, ?, ?)`,
		link.ID, link.SceneID, link.Name, link.PublishCode, link.AuthMode, link.AccessToken,
		link.IPWhitelist, boolToInt(link.AllowControl), expVal, boolToInt(link.Enabled), link.PolicyVersion,
		link.CreatedBy, link.UpdatedBy, now, now,
	)
	if sqlcompat.IsUniqueViolation(err) {
		return response.ErrConflict("发布短链编码冲突，请重试")
	}
	return err
}

// UpdateLink updates a PublishLink's policy and increments `policy_version` so active
// sessions immediately reflect any auth/IP/control/expiry change.
func (s *Store) UpdateLink(ctx context.Context, link *PublishLink) (*PublishLink, error) {
	existing, err := s.GetLinkByID(ctx, link.ID)
	if err != nil {
		return nil, err
	}
	accessToken := existing.AccessToken
	authMode := link.AuthMode
	if authMode == AuthModeAccessToken {
		if strings.TrimSpace(accessToken) == "" {
			tok, genErr := NewAccessToken()
			if genErr != nil {
				return nil, genErr
			}
			accessToken = tok
		}
	} else {
		authMode = AuthModePublic
		accessToken = ""
	}
	var expVal any
	if link.ExpiresAt != nil {
		expVal = link.ExpiresAt.UTC()
	}
	now := time.Now().UTC()
	_, err = s.db.ExecContext(
		ctx,
		`UPDATE runtime_publish_link SET
			name = ?, auth_mode = ?, access_token = ?, ip_whitelist = ?,
			allow_control = ?, expires_at = ?, enabled = ?,
			policy_version = policy_version + 1, updated_by = ?, updated_at = ?
		 WHERE id = ?`,
		link.Name, authMode, accessToken, link.IPWhitelist,
		boolToInt(link.AllowControl), expVal, boolToInt(link.Enabled),
		link.UpdatedBy, now, link.ID,
	)
	if err != nil {
		return nil, err
	}
	return s.GetLinkByID(ctx, link.ID)
}

// UpdateLinkStatus toggles `enabled` and increments `policy_version`.
func (s *Store) UpdateLinkStatus(ctx context.Context, linkID string, enabled bool, operator string) (*PublishLink, error) {
	res, err := s.db.ExecContext(
		ctx,
		`UPDATE runtime_publish_link SET
			enabled = ?, policy_version = policy_version + 1, updated_by = ?, updated_at = ?
		 WHERE id = ?`,
		boolToInt(enabled), operator, time.Now().UTC(), linkID,
	)
	if err != nil {
		return nil, err
	}
	if n, _ := res.RowsAffected(); n == 0 {
		return nil, response.ErrNotFound("发布链接不存在")
	}
	return s.GetLinkByID(ctx, linkID)
}

// ResetLinkAccessToken generates a fresh `trk_...` token and increments `policy_version`,
// immediately invalidating any previously issued `X-Runtime-Token`.
func (s *Store) ResetLinkAccessToken(ctx context.Context, linkID, operator string) (*PublishLink, error) {
	tok, err := NewAccessToken()
	if err != nil {
		return nil, err
	}
	res, err := s.db.ExecContext(
		ctx,
		`UPDATE runtime_publish_link SET
			auth_mode = ?, access_token = ?, policy_version = policy_version + 1,
			updated_by = ?, updated_at = ?
		 WHERE id = ?`,
		AuthModeAccessToken, tok, operator, time.Now().UTC(), linkID,
	)
	if err != nil {
		return nil, err
	}
	if n, _ := res.RowsAffected(); n == 0 {
		return nil, response.ErrNotFound("发布链接不存在")
	}
	return s.GetLinkByID(ctx, linkID)
}

// DeleteLink permanently removes a publish link.
func (s *Store) DeleteLink(ctx context.Context, linkID string) error {
	res, err := s.db.ExecContext(ctx, "DELETE FROM runtime_publish_link WHERE id = ?", linkID)
	if err != nil {
		return err
	}
	if n, _ := res.RowsAffected(); n == 0 {
		return response.ErrNotFound("发布链接不存在")
	}
	return nil
}

// FlushVisitDeltas persists batched in-memory visit counts and last-visit metadata.
func (s *Store) FlushVisitDeltas(ctx context.Context, deltas []VisitDelta) error {
	if len(deltas) == 0 {
		return nil
	}
	return s.WithTx(ctx, func(tx *sql.Tx) error {
		for _, d := range deltas {
			if d.LinkID == "" || d.CountDelta <= 0 {
				continue
			}
			_, err := tx.ExecContext(
				ctx,
				`UPDATE runtime_publish_link SET
					visit_count = visit_count + ?,
					last_visit_at = ?,
					last_visit_ip = ?
				 WHERE id = ?`,
				d.CountDelta, d.LastVisitAt.UTC(), d.LastVisitIP, d.LinkID,
			)
			if err != nil {
				return err
			}
		}
		return nil
	})
}

func boolToInt(v bool) int {
	if v {
		return 1
	}
	return 0
}
