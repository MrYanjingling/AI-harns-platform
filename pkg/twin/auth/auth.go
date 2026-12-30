package auth

import (
	"context"
	"errors"
	"fmt"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
	"github.com/redis/go-redis/v9"
	"golang.org/x/crypto/bcrypt"

	"harns-platform/pkg/twin/apis"
	"harns-platform/pkg/twin/apis/response"
	"harns-platform/pkg/twin/httpx"
	"harns-platform/pkg/twin/logging"
	"harns-platform/pkg/twin/user"
)

const (
	sessionKeyPrefix   = "twin:auth:session:"
	userSessionsPrefix = "twin:auth:user_sessions:"
	contextSessionKey  = "auth.session"
)

// Config controls JWT signing, Redis session TTL, and brute-force lockout.
type Config struct {
	TokenHeader    string `json:"token-header" yaml:"token-header"`
	TokenSecret    string `json:"token-secret" yaml:"token-secret"`
	ExpireMinutes  int    `json:"expire-minutes" yaml:"expire-minutes"`
	RefreshMinutes int    `json:"refresh-minutes" yaml:"refresh-minutes"`
	MaxLoginFailed int    `json:"max-login-failed" yaml:"max-login-failed"`
	LockMinutes    int    `json:"lock-minutes" yaml:"lock-minutes"`
}

func (c *Config) normalize() {
	if c.TokenHeader == "" {
		c.TokenHeader = "Authorization"
	}
	if c.ExpireMinutes == 0 {
		c.ExpireMinutes = 60
	}
	if c.RefreshMinutes <= 0 {
		c.RefreshMinutes = 10
	}
	if c.MaxLoginFailed <= 0 {
		c.MaxLoginFailed = 5
	}
	if c.LockMinutes <= 0 {
		c.LockMinutes = 60
	}
}

// Session represents an active login session stored in Redis.
type Session struct {
	SessionID string    `json:"sessionId"`
	UserID    string    `json:"userId"`
	UserName  string    `json:"userName"`
	LoginAt   time.Time `json:"loginAt"`
	IP        string    `json:"ip"`
	UserAgent string    `json:"userAgent"`
}

type claims struct {
	SessionID string `json:"sid"`
	UserID    string `json:"uid"`
	UserName  string `json:"uname"`
	jwt.RegisteredClaims
}

// Service provides login, logout, JWT verification, and pluggable session persistence.
type Service struct {
	users    *user.Service
	sessions SessionStore
	cfg      Config
}

func NewService(users *user.Service, rdb redis.UniversalClient, cfg Config) (*Service, error) {
	var store SessionStore
	if rdb != nil {
		store = NewRedisSessionStore(rdb)
	}
	return NewServiceWithSessionStore(users, store, cfg)
}

// NewServiceWithSessionStore constructs an auth Service backed by any SessionStore
// (e.g. RedisSessionStore or SQLSessionStore; nil falls back to stateless JWT).
func NewServiceWithSessionStore(users *user.Service, sessions SessionStore, cfg Config) (*Service, error) {
	cfg.normalize()
	if len(cfg.TokenSecret) < 16 {
		return nil, fmt.Errorf("security.token-secret must be at least 16 characters")
	}
	return &Service{
		users:    users,
		sessions: sessions,
		cfg:      cfg,
	}, nil
}

type loginRequest struct {
	UserName string `json:"userName"`
	Username string `json:"username"`
	Password string `json:"password" binding:"required,max=128"`
}

type loginResponse struct {
	Token string     `json:"token"`
	User  *user.User `json:"user"`
}

// LoginHandler handles POST /api/v1/auth/login.
func (s *Service) LoginHandler(c *gin.Context) {
	var req loginRequest
	if !httpx.BindJSON(c, &req) {
		return
	}
	account := strings.TrimSpace(req.Username)
	if account == "" {
		account = strings.TrimSpace(req.UserName)
	}
	if account == "" {
		response.WriteError(c, response.ErrBadRequest("用户名不能为空"))
		return
	}

	token, u, err := s.Login(c.Request.Context(), account, req.Password, c.ClientIP(), c.Request.UserAgent())
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, loginResponse{Token: token, User: u})
}

// LogoutHandler handles POST /api/v1/auth/logout.
func (s *Service) LogoutHandler(c *gin.Context) {
	rawToken := extractBearerToken(c.GetHeader(s.cfg.TokenHeader))
	if rawToken != "" {
		_ = s.Logout(c.Request.Context(), rawToken)
	}
	response.WriteOK(c, nil)
}

// CurrentUserHandler handles GET /api/v1/auth/me (and /api/v1/auth/index).
func (s *Service) CurrentUserHandler(c *gin.Context) {
	sess := SessionFromContext(c)
	if sess == nil {
		response.WriteError(c, response.ErrUnauthorized(""))
		return
	}
	u, err := s.users.GetByID(c.Request.Context(), sess.UserID)
	if err != nil {
		response.WriteError(c, err)
		return
	}
	response.WriteOK(c, u)
}

// Auth returns a Gin middleware that verifies JWT + Redis session and refreshes sliding TTL.
func (s *Service) Auth() gin.HandlerFunc {
	return func(c *gin.Context) {
		rawToken := extractBearerToken(c.GetHeader(s.cfg.TokenHeader))
		if rawToken == "" {
			rawToken = extractBearerToken(c.Query("token"))
		}
		if rawToken == "" {
			response.WriteError(c, response.ErrUnauthorized(""))
			c.Abort()
			return
		}
		sess, err := s.Verify(c.Request.Context(), rawToken)
		if err != nil {
			response.WriteError(c, err)
			c.Abort()
			return
		}
		c.Set(contextSessionKey, sess)
		c.Set(user.OperatorKey, sess.UserName)
		c.Next()
	}
}

// SessionFromContext returns the authenticated session bound to the Gin context.
func SessionFromContext(c *gin.Context) *Session {
	v, ok := c.Get(contextSessionKey)
	if !ok {
		return nil
	}
	sess, _ := v.(*Session)
	return sess
}

// Login validates credentials, enforces account lock/status, and issues a JWT + Redis session.
func (s *Service) Login(ctx context.Context, username, password, ip, ua string) (string, *user.User, error) {
	u, err := s.users.GetByUserName(ctx, username)
	if err != nil {
		return "", nil, response.ErrInvalidCredentials()
	}
	if u.Status != user.StatusEnabled {
		return "", nil, response.ErrAccountDisabled()
	}
	now := time.Now()
	if u.LockedUntil != nil && u.LockedUntil.After(now) {
		return "", nil, response.ErrAccountLocked()
	}

	if err := bcrypt.CompareHashAndPassword([]byte(u.Password), []byte(password)); err != nil {
		failures := u.LoginFailureTimes + 1
		var lockUntil *time.Time
		if failures >= s.cfg.MaxLoginFailed {
			t := now.Add(time.Duration(s.cfg.LockMinutes) * time.Minute)
			lockUntil = &t
		}
		_ = s.users.RecordLoginFailure(ctx, u.ID, failures, lockUntil)
		if lockUntil != nil {
			return "", nil, response.ErrAccountLocked()
		}
		return "", nil, response.ErrInvalidCredentials()
	}

	_ = s.users.RecordLoginSuccess(ctx, u.ID, now)

	ttl := s.sessionTTL(u)
	sessionID := apis.NewID()
	sess := &Session{
		SessionID: sessionID,
		UserID:    u.ID,
		UserName:  u.UserName,
		LoginAt:   now,
		IP:        ip,
		UserAgent: ua,
	}
	if err := s.saveSession(ctx, sess, ttl); err != nil {
		return "", nil, response.ErrInternal("保存登录会话失败")
	}

	token, err := s.signJWT(sess)
	if err != nil {
		return "", nil, response.ErrInternal("签发登录令牌失败")
	}
	u.LastLoginTime = &now
	u.LoginFailureTimes = 0
	return token, u, nil
}

// Verify parses the JWT and checks that the session still exists in the SessionStore.
func (s *Service) Verify(ctx context.Context, rawToken string) (*Session, error) {
	cl, err := s.parseJWT(rawToken)
	if err != nil {
		return nil, response.ErrLoginExpired()
	}
	if s.sessions == nil {
		return &Session{SessionID: cl.SessionID, UserID: cl.UserID, UserName: cl.UserName}, nil
	}
	refreshThreshold := time.Duration(s.cfg.RefreshMinutes) * time.Minute
	fullTTL := time.Duration(s.cfg.ExpireMinutes) * time.Minute
	sess, err := s.sessions.Get(ctx, cl.SessionID, refreshThreshold, fullTTL)
	if errors.Is(err, ErrSessionNotFound) {
		return nil, response.ErrLoginExpired()
	}
	if err != nil {
		logging.ErrorS(err, "AI-harns-twin session verification failed")
		return nil, response.ErrInternalI18n("common.internal_error")
	}
	return sess, nil
}

// Logout removes the active session from the SessionStore.
func (s *Service) Logout(ctx context.Context, rawToken string) error {
	cl, err := s.parseJWT(rawToken)
	if err != nil || s.sessions == nil {
		return nil
	}
	return s.sessions.Delete(ctx, cl.UserID, cl.SessionID)
}

// InvalidateUserSessions revokes every active session belonging to userID.
func (s *Service) InvalidateUserSessions(ctx context.Context, userID string) {
	if s.sessions == nil {
		return
	}
	_ = s.sessions.DeleteByUser(ctx, userID)
}

func (s *Service) sessionTTL(u *user.User) time.Duration {
	mins := s.cfg.ExpireMinutes
	if u.ExpireTimes > 0 {
		mins = u.ExpireTimes
	}
	if mins < 0 {
		return 0
	}
	return time.Duration(mins) * time.Minute
}

func (s *Service) saveSession(ctx context.Context, sess *Session, ttl time.Duration) error {
	if s.sessions == nil {
		return nil
	}
	return s.sessions.Save(ctx, sess, ttl)
}

func (s *Service) signJWT(sess *Session) (string, error) {
	cl := claims{
		SessionID: sess.SessionID,
		UserID:    sess.UserID,
		UserName:  sess.UserName,
		RegisteredClaims: jwt.RegisteredClaims{
			IssuedAt: jwt.NewNumericDate(sess.LoginAt),
			Issuer:   "ai-harns-twin",
		},
	}
	tok := jwt.NewWithClaims(jwt.SigningMethodHS256, cl)
	return tok.SignedString([]byte(s.cfg.TokenSecret))
}

func (s *Service) parseJWT(raw string) (*claims, error) {
	tok, err := jwt.ParseWithClaims(raw, &claims{}, func(t *jwt.Token) (any, error) {
		if _, ok := t.Method.(*jwt.SigningMethodHMAC); !ok {
			return nil, fmt.Errorf("unexpected signing method: %v", t.Header["alg"])
		}
		return []byte(s.cfg.TokenSecret), nil
	})
	if err != nil || !tok.Valid {
		return nil, errors.New("invalid token")
	}
	cl, ok := tok.Claims.(*claims)
	if !ok || cl.SessionID == "" {
		return nil, errors.New("invalid claims")
	}
	return cl, nil
}

func extractBearerToken(header string) string {
	h := strings.TrimSpace(header)
	if h == "" {
		return ""
	}
	if len(h) > 7 && strings.EqualFold(h[:7], "Bearer ") {
		return strings.TrimSpace(h[7:])
	}
	return h
}
