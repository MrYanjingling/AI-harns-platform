package apitoken

import (
	"crypto/rsa"
	"fmt"
	"net/http"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"

	"harns-platform/pkg/apis/response"
	"harns-platform/pkg/gateway/licensemgr"
)

// Options configures the API token verifier.
type Options struct {
	// PublicKeyFile is the PEM encoded RSA public key. The gateway reuses the
	// license/OTA public key by default.
	PublicKeyFile string
	// Audience is the expected audience claim, normally the gateway id.
	Audience string
	// Leeway tolerates clock skew when validating exp/nbf.
	Leeway time.Duration
}

// Service verifies third-party API tokens signed with the gateway RSA key.
type Service struct {
	publicKey *rsa.PublicKey
	audience  string
	leeway    time.Duration
}

// NewService loads the public key and builds the verifier.
func NewService(opts Options) (*Service, error) {
	key, err := licensemgr.LoadPublicKey(opts.PublicKeyFile)
	if err != nil {
		return nil, err
	}
	if opts.Leeway <= 0 {
		opts.Leeway = 30 * time.Second
	}
	return &Service{
		publicKey: key,
		audience:  strings.TrimSpace(opts.Audience),
		leeway:    opts.Leeway,
	}, nil
}

// Verify validates the RS256 signature, audience and time claims of a token.
func (s *Service) Verify(raw string) (*Claims, error) {
	raw = strings.TrimSpace(raw)
	if raw == "" {
		return nil, ErrMissing
	}
	if s == nil || s.publicKey == nil {
		return nil, fmt.Errorf("%w: public key is unavailable", ErrInvalid)
	}
	claims := &Claims{}
	options := []jwt.ParserOption{
		jwt.WithValidMethods([]string{jwt.SigningMethodRS256.Alg()}),
		jwt.WithExpirationRequired(),
		jwt.WithLeeway(s.leeway),
	}
	if s.audience != "" {
		options = append(options, jwt.WithAudience(s.audience))
	}
	token, err := jwt.ParseWithClaims(raw, claims, func(token *jwt.Token) (interface{}, error) {
		if token.Method.Alg() != jwt.SigningMethodRS256.Alg() {
			return nil, fmt.Errorf("%w: unexpected signing method %q", ErrInvalid, token.Method.Alg())
		}
		return s.publicKey, nil
	}, options...)
	if err != nil {
		return nil, fmt.Errorf("%w: %v", ErrInvalid, err)
	}
	if token == nil || !token.Valid {
		return nil, fmt.Errorf("%w: signature verification failed", ErrInvalid)
	}
	if strings.TrimSpace(claims.Subject) == "" {
		return nil, fmt.Errorf("%w: subject is required", ErrInvalid)
	}
	return claims, nil
}

// RequireOrSession authenticates requests carrying X-Api-Token with the public
// key and falls back to the session middleware when the header is absent.
func (s *Service) RequireOrSession(session gin.HandlerFunc) gin.HandlerFunc {
	return func(c *gin.Context) {
		raw := c.GetHeader(HeaderName)
		if strings.TrimSpace(raw) == "" {
			if session != nil {
				session(c)
				return
			}
			response.WriteError(c, http.StatusUnauthorized, response.ErrUnauthorized())
			c.Abort()
			return
		}
		claims, err := s.Verify(raw)
		if err != nil {
			response.WriteError(c, http.StatusUnauthorized, response.ErrUnauthorized())
			c.Abort()
			return
		}
		c.Set(contextKey, claims)
		c.Next()
	}
}

// FromContext returns the verified API token claims, if any.
func FromContext(c *gin.Context) *Claims {
	if c == nil {
		return nil
	}
	value, ok := c.Get(contextKey)
	if !ok {
		return nil
	}
	claims, _ := value.(*Claims)
	return claims
}
