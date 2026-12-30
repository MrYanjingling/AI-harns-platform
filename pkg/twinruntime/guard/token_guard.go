package guard

import (
	"errors"
	"fmt"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"

	"harns-platform/pkg/twin/apis/response"
	"harns-platform/pkg/twinruntime/cache"
	"harns-platform/pkg/twinruntime/store"
)

const (
	RuntimeTokenTTL        = 2 * time.Hour
	RuntimeTokenHeader     = "X-Runtime-Token"
	RuntimeTokenQueryParam = "rt"

	contextClaimsKey   = "twinruntime.claims"
	contextRawTokenKey = "twinruntime.raw_token"
)

// RuntimeClaims encodes the visitor session bound to a specific PublishLink and policyVersion.
type RuntimeClaims struct {
	LinkID        string `json:"lid"`
	PublishCode   string `json:"pcode"`
	EntrySceneID  string `json:"sid"`
	PolicyVersion int64  `json:"pver"`
	AllowControl  bool   `json:"ctrl"`
	jwt.RegisteredClaims
}

// Signer issues and validates short-lived visitor `X-Runtime-Token` JWTs against live RuntimeCache state.
type Signer struct {
	secret  []byte
	rtCache *cache.RuntimeCache
}

func NewSigner(secret string, rtCache *cache.RuntimeCache) (*Signer, error) {
	if len(secret) < 16 {
		return nil, fmt.Errorf("runtime token secret must be at least 16 characters")
	}
	return &Signer{
		secret:  []byte(secret),
		rtCache: rtCache,
	}, nil
}

// IssueToken mints a 2-hour HS256 runtime session token (capped at link.ExpiresAt if sooner).
func (s *Signer) IssueToken(link *store.PublishLink) (string, time.Time, error) {
	if link == nil {
		return "", time.Time{}, errors.New("nil publish link")
	}
	now := time.Now().UTC()
	exp := now.Add(RuntimeTokenTTL)
	if link.ExpiresAt != nil && link.ExpiresAt.UTC().Before(exp) {
		exp = link.ExpiresAt.UTC()
	}
	claims := RuntimeClaims{
		LinkID:        link.ID,
		PublishCode:   link.PublishCode,
		EntrySceneID:  link.SceneID,
		PolicyVersion: link.PolicyVersion,
		AllowControl:  link.AllowControl,
		RegisteredClaims: jwt.RegisteredClaims{
			Issuer:    "harns-twin-runtime",
			Subject:   link.PublishCode,
			IssuedAt:  jwt.NewNumericDate(now),
			ExpiresAt: jwt.NewNumericDate(exp),
		},
	}
	tok := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	signed, err := tok.SignedString(s.secret)
	if err != nil {
		return "", time.Time{}, err
	}
	return signed, exp, nil
}

// ParseToken verifies the cryptographic signature and expiry of rawToken.
func (s *Signer) ParseToken(rawToken string) (*RuntimeClaims, error) {
	trimmed := strings.TrimSpace(rawToken)
	if trimmed == "" {
		return nil, response.ErrForbidden("访问被拒绝：缺少运行态访问凭证")
	}
	var claims RuntimeClaims
	parsed, err := jwt.ParseWithClaims(trimmed, &claims, func(token *jwt.Token) (any, error) {
		if _, ok := token.Method.(*jwt.SigningMethodHMAC); !ok {
			return nil, fmt.Errorf("unexpected signing method: %v", token.Header["alg"])
		}
		return s.secret, nil
	})
	if err != nil || !parsed.Valid {
		return nil, response.ErrForbidden("访问被拒绝：运行态会话已过期或无效")
	}
	return &claims, nil
}

// ValidateSession verifies rawToken against both JWT claims and live RuntimeCache link/scene policy.
func (s *Signer) ValidateSession(rawToken, clientIP string) (*RuntimeClaims, *store.PublishLink, *store.RuntimeScene, error) {
	claims, err := s.ParseToken(rawToken)
	if err != nil {
		return nil, nil, nil, err
	}
	if s.rtCache == nil {
		return nil, nil, nil, response.ErrForbidden("访问被拒绝：运行态缓存未就绪")
	}
	link := s.rtCache.GetLinkByID(claims.LinkID)
	if link == nil || !link.Enabled {
		return nil, nil, nil, response.ErrForbidden("访问被拒绝：发布链接不存在或已停用")
	}
	if link.ExpiresAt != nil && time.Now().UTC().After(link.ExpiresAt.UTC()) {
		return nil, nil, nil, response.ErrForbidden("访问被拒绝：发布链接已过期")
	}
	if link.PolicyVersion != claims.PolicyVersion {
		return nil, nil, nil, response.ErrForbidden("访问被拒绝：访问权限策略已更新，请刷新访问")
	}
	if !MatchIPWhitelist(clientIP, link.IPWhitelist) {
		return nil, nil, nil, response.ErrForbidden("访问被拒绝：当前客户端 IP 未在白名单中")
	}
	sc := s.rtCache.GetScene(claims.EntrySceneID)
	if sc == nil || sc.Status != store.SceneStatusEnabled {
		return nil, nil, nil, response.ErrForbidden("访问被拒绝：该场景已下线")
	}
	claims.AllowControl = link.AllowControl
	return claims, link, sc, nil
}

// Middleware guards `/api/runtime/v1/*` visitor endpoints with `X-Runtime-Token` (or `?rt=` for WebSocket).
func (s *Signer) Middleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		rawToken := strings.TrimSpace(c.GetHeader(RuntimeTokenHeader))
		if rawToken == "" {
			rawToken = strings.TrimSpace(c.Query(RuntimeTokenQueryParam))
		}
		claims, _, _, err := s.ValidateSession(rawToken, c.ClientIP())
		if err != nil {
			response.WriteError(c, err)
			c.Abort()
			return
		}
		c.Set(contextClaimsKey, claims)
		c.Set(contextRawTokenKey, rawToken)
		c.Next()
	}
}

// ClaimsFromContext retrieves validated RuntimeClaims from a guarded Gin context.
func ClaimsFromContext(c *gin.Context) *RuntimeClaims {
	if v, ok := c.Get(contextClaimsKey); ok {
		if cl, ok := v.(*RuntimeClaims); ok {
			return cl
		}
	}
	return nil
}

// RawTokenFromContext retrieves the raw JWT string from a guarded Gin context.
func RawTokenFromContext(c *gin.Context) string {
	if v, ok := c.Get(contextRawTokenKey); ok {
		if str, ok := v.(string); ok {
			return str
		}
	}
	return ""
}
