package apiclient

import (
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"database/sql"
	"errors"
	"fmt"
	"strings"
	"time"

	"github.com/golang-jwt/jwt/v5"
)

const (
	HeaderName         = "X-Api-Token"
	TokenIssuer        = "ai-harns-twin"
	TokenAudience      = "harns-iot"
	KeyDerivationLabel = "harns-iot-api-token-v1"
	MaxTokenTTL        = 60 * time.Minute
)

type Claims struct {
	jwt.RegisteredClaims
	Name string `json:"name,omitempty"`
}

var ErrTokenInvalid = errors.New("api token invalid")

func SigningKey(secret string) []byte {
	mac := hmac.New(sha256.New, []byte(secret))
	_, _ = mac.Write([]byte(KeyDerivationLabel))
	return mac.Sum(nil)
}

// VerifyToken validates an X-Api-Token for the Harns IoT platform.
func (s *Service) VerifyToken(ctx context.Context, raw string) (*Claims, *Client, error) {
	raw = strings.TrimSpace(raw)
	if raw == "" {
		return nil, nil, ErrTokenInvalid
	}
	unverified := &Claims{}
	parser := jwt.NewParser(jwt.WithValidMethods([]string{jwt.SigningMethodHS256.Alg()}))
	if _, _, err := parser.ParseUnverified(raw, unverified); err != nil {
		return nil, nil, ErrTokenInvalid
	}
	clientID := strings.TrimSpace(unverified.Subject)
	if clientID == "" {
		return nil, nil, ErrTokenInvalid
	}
	client, err := s.store.GetByClientID(ctx, clientID)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, nil, ErrTokenInvalid
	}
	if err != nil {
		return nil, nil, err
	}
	if client.Status != StatusEnabled {
		return nil, nil, ErrTokenInvalid
	}
	now := time.Now().UTC()
	if client.ExpiresAt != nil && !now.Before(*client.ExpiresAt) {
		return nil, nil, ErrTokenInvalid
	}
	secret, err := s.codec.decryptString(client.ClientSecret)
	if err != nil {
		return nil, nil, fmt.Errorf("%w: %v", ErrTokenInvalid, err)
	}
	claims := &Claims{}
	options := []jwt.ParserOption{
		jwt.WithValidMethods([]string{jwt.SigningMethodHS256.Alg()}),
		jwt.WithExpirationRequired(),
		jwt.WithLeeway(30 * time.Second),
		jwt.WithIssuer(TokenIssuer),
		jwt.WithAudience(TokenAudience),
	}
	token, err := jwt.ParseWithClaims(raw, claims, func(token *jwt.Token) (any, error) {
		if token.Method.Alg() != jwt.SigningMethodHS256.Alg() {
			return nil, ErrTokenInvalid
		}
		return SigningKey(secret), nil
	}, options...)
	if err != nil || token == nil || !token.Valid {
		return nil, nil, ErrTokenInvalid
	}
	if strings.TrimSpace(claims.Subject) != client.ClientID {
		return nil, nil, ErrTokenInvalid
	}
	if claims.IssuedAt == nil || claims.ExpiresAt == nil {
		return nil, nil, ErrTokenInvalid
	}
	if claims.ExpiresAt.Time.Sub(claims.IssuedAt.Time) > MaxTokenTTL+time.Minute {
		return nil, nil, ErrTokenInvalid
	}
	claims.Name = client.Name
	return claims, client, nil
}
