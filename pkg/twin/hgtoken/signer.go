// Package hgtoken signs short-lived HS256 JWTs for calling Harns Gateway
// third-party APIs via the X-Api-Token header.
package hgtoken

import (
	"crypto/hmac"
	"crypto/sha256"
	"fmt"
	"strings"
	"time"

	"github.com/golang-jwt/jwt/v5"
)

const (
	// HeaderName is the request header carrying the signed token.
	HeaderName = "X-Api-Token"
	// DefaultIssuer identifies tokens issued by AI-harns-twin.
	DefaultIssuer = "harns"
	// DefaultSubject is the token subject.
	DefaultSubject = "ai-harns-twin"
	// DefaultTTL is the default token validity.
	DefaultTTL = 60 * time.Minute
	// KeyDerivationLabel binds the derived HMAC key to gateway API token usage.
	KeyDerivationLabel = "harns-gateway-api-token-v1"
)

// SigningKey derives the HS256 signing key from the gateway secret.
func SigningKey(secret string) []byte {
	mac := hmac.New(sha256.New, []byte(secret))
	_, _ = mac.Write([]byte(KeyDerivationLabel))
	return mac.Sum(nil)
}

// Sign issues a short-lived HS256 token whose audience is the target gateway id.
func Sign(gatewayID, secret string) (string, error) {
	gatewayID = strings.TrimSpace(gatewayID)
	secret = strings.TrimSpace(secret)
	if gatewayID == "" {
		return "", fmt.Errorf("harns gateway id is required for the api token audience")
	}
	if secret == "" {
		return "", fmt.Errorf("harns gateway secret is required for the api token signature")
	}
	now := time.Now()
	claims := jwt.RegisteredClaims{
		Issuer:    DefaultIssuer,
		Subject:   DefaultSubject,
		Audience:  jwt.ClaimStrings{gatewayID},
		IssuedAt:  jwt.NewNumericDate(now),
		NotBefore: jwt.NewNumericDate(now.Add(-time.Minute)),
		ExpiresAt: jwt.NewNumericDate(now.Add(DefaultTTL)),
	}
	return jwt.NewWithClaims(jwt.SigningMethodHS256, claims).SignedString(SigningKey(secret))
}
