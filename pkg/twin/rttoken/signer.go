// Package rttoken signs short-lived HS256 JWTs for Twin Studio publishing to
// Harns Twin Runtime via the X-Api-Token header.
package rttoken

import (
	"crypto/hmac"
	"crypto/sha256"
	"fmt"
	"strings"
	"time"

	"github.com/golang-jwt/jwt/v5"
)

const (
	HeaderName         = "X-Api-Token"
	DefaultIssuer      = "harns-twin-studio"
	DefaultSubject     = "ai-harns-twin-studio"
	DefaultTTL         = 60 * time.Minute
	KeyDerivationLabel = "harns-twin-runtime-api-token-v1"
)

func SigningKey(secret string) []byte {
	mac := hmac.New(sha256.New, []byte(secret))
	_, _ = mac.Write([]byte(KeyDerivationLabel))
	return mac.Sum(nil)
}

func Sign(runtimeID, secret string) (string, error) {
	runtimeID = strings.TrimSpace(runtimeID)
	secret = strings.TrimSpace(secret)
	if runtimeID == "" {
		return "", fmt.Errorf("runtime id is required for the api token audience")
	}
	if secret == "" {
		return "", fmt.Errorf("runtime secret is required for the api token signature")
	}
	now := time.Now()
	claims := jwt.RegisteredClaims{
		Issuer:    DefaultIssuer,
		Subject:   DefaultSubject,
		Audience:  jwt.ClaimStrings{runtimeID},
		IssuedAt:  jwt.NewNumericDate(now),
		NotBefore: jwt.NewNumericDate(now.Add(-time.Minute)),
		ExpiresAt: jwt.NewNumericDate(now.Add(DefaultTTL)),
	}
	return jwt.NewWithClaims(jwt.SigningMethodHS256, claims).SignedString(SigningKey(secret))
}
