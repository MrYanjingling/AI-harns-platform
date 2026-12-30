package auth

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"time"

	"github.com/redis/go-redis/v9"

	"harns-platform/pkg/twin/sqlcompat"
)

// ErrSessionNotFound indicates the session has expired or was revoked.
var ErrSessionNotFound = errors.New("session not found")

// SessionStore abstracts active login session storage across Redis (Twin Studio
// or multi-replica Runtime) and local SQLite/MySQL (zero-dependency Runtime).
type SessionStore interface {
	Save(ctx context.Context, sess *Session, ttl time.Duration) error
	Get(ctx context.Context, sessionID string, refreshThreshold, fullTTL time.Duration) (*Session, error)
	Delete(ctx context.Context, userID, sessionID string) error
	DeleteByUser(ctx context.Context, userID string) error
}

// RedisSessionStore persists login sessions in Redis with sliding TTL refresh.
type RedisSessionStore struct {
	rdb redis.UniversalClient
}

func NewRedisSessionStore(rdb redis.UniversalClient) *RedisSessionStore {
	if rdb == nil {
		return nil
	}
	return &RedisSessionStore{rdb: rdb}
}

func (s *RedisSessionStore) Save(ctx context.Context, sess *Session, ttl time.Duration) error {
	raw, err := json.Marshal(sess)
	if err != nil {
		return err
	}
	pipe := s.rdb.Pipeline()
	pipe.Set(ctx, sessionKeyPrefix+sess.SessionID, raw, ttl)
	pipe.SAdd(ctx, userSessionsPrefix+sess.UserID, sess.SessionID)
	if ttl > 0 {
		pipe.Expire(ctx, userSessionsPrefix+sess.UserID, ttl)
	}
	_, err = pipe.Exec(ctx)
	return err
}

func (s *RedisSessionStore) Get(ctx context.Context, sessionID string, refreshThreshold, fullTTL time.Duration) (*Session, error) {
	key := sessionKeyPrefix + sessionID
	data, err := s.rdb.Get(ctx, key).Bytes()
	if errors.Is(err, redis.Nil) {
		return nil, ErrSessionNotFound
	}
	if err != nil {
		return nil, err
	}
	var sess Session
	if err := json.Unmarshal(data, &sess); err != nil {
		return nil, ErrSessionNotFound
	}
	if rem, err := s.rdb.TTL(ctx, key).Result(); err == nil && rem > 0 && refreshThreshold > 0 && fullTTL > 0 {
		if rem < refreshThreshold {
			_ = s.rdb.Expire(ctx, key, fullTTL)
		}
	}
	return &sess, nil
}

func (s *RedisSessionStore) Delete(ctx context.Context, userID, sessionID string) error {
	pipe := s.rdb.Pipeline()
	pipe.Del(ctx, sessionKeyPrefix+sessionID)
	pipe.SRem(ctx, userSessionsPrefix+userID, sessionID)
	_, err := pipe.Exec(ctx)
	return err
}

func (s *RedisSessionStore) DeleteByUser(ctx context.Context, userID string) error {
	setKey := userSessionsPrefix + userID
	sids, err := s.rdb.SMembers(ctx, setKey).Result()
	if err != nil || len(sids) == 0 {
		return err
	}
	keys := make([]string, 0, len(sids)+1)
	for _, sid := range sids {
		keys = append(keys, sessionKeyPrefix+sid)
	}
	keys = append(keys, setKey)
	return s.rdb.Del(ctx, keys...).Err()
}

// SQLSessionStore persists login sessions in the `runtime_session` SQL table
// (compatible with both SQLite and MySQL) so edge deployments need no Redis.
type SQLSessionStore struct {
	db *sql.DB
}

func NewSQLSessionStore(db *sql.DB) *SQLSessionStore {
	if db == nil {
		return nil
	}
	return &SQLSessionStore{db: db}
}

func (s *SQLSessionStore) Save(ctx context.Context, sess *Session, ttl time.Duration) error {
	now := time.Now().UTC()
	// Opportunistically prune expired sessions to keep the table compact.
	_, _ = s.db.ExecContext(ctx, "DELETE FROM runtime_session WHERE expires_at IS NOT NULL AND expires_at < ?", now)

	var expiresAt any
	if ttl > 0 {
		expiresAt = now.Add(ttl)
	}
	_, err := s.db.ExecContext(
		ctx,
		`INSERT INTO runtime_session (session_id, user_id, user_name, ip, user_agent, login_at, expires_at, created_at)
		 VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
		sess.SessionID,
		sess.UserID,
		sess.UserName,
		sess.IP,
		sess.UserAgent,
		sess.LoginAt.UTC(),
		expiresAt,
		now,
	)
	return err
}

func (s *SQLSessionStore) Get(ctx context.Context, sessionID string, refreshThreshold, fullTTL time.Duration) (*Session, error) {
	var (
		sess       Session
		rawLoginAt any
		rawExpires any
	)
	err := s.db.QueryRowContext(
		ctx,
		`SELECT session_id, user_id, user_name, ip, user_agent, login_at, expires_at
		 FROM runtime_session WHERE session_id = ?`,
		sessionID,
	).Scan(
		&sess.SessionID,
		&sess.UserID,
		&sess.UserName,
		&sess.IP,
		&sess.UserAgent,
		&rawLoginAt,
		&rawExpires,
	)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, ErrSessionNotFound
	}
	if err != nil {
		return nil, err
	}
	if loginAt, parseErr := sqlcompat.ParseTime(rawLoginAt); parseErr == nil {
		sess.LoginAt = loginAt
	}
	expPtr, parseErr := sqlcompat.ParseNullTime(rawExpires)
	if parseErr != nil {
		return nil, ErrSessionNotFound
	}
	now := time.Now().UTC()
	if expPtr != nil {
		if !expPtr.After(now) {
			_, _ = s.db.ExecContext(ctx, "DELETE FROM runtime_session WHERE session_id = ?", sessionID)
			return nil, ErrSessionNotFound
		}
		if refreshThreshold > 0 && fullTTL > 0 && expPtr.Sub(now) < refreshThreshold {
			_, _ = s.db.ExecContext(
				ctx,
				"UPDATE runtime_session SET expires_at = ? WHERE session_id = ?",
				now.Add(fullTTL),
				sessionID,
			)
		}
	}
	return &sess, nil
}

func (s *SQLSessionStore) Delete(ctx context.Context, _, sessionID string) error {
	_, err := s.db.ExecContext(ctx, "DELETE FROM runtime_session WHERE session_id = ?", sessionID)
	return err
}

func (s *SQLSessionStore) DeleteByUser(ctx context.Context, userID string) error {
	_, err := s.db.ExecContext(ctx, "DELETE FROM runtime_session WHERE user_id = ?", userID)
	return err
}
