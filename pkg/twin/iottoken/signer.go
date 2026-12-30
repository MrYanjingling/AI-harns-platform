// Package iottoken signs short-lived HS256 JWTs for calling Harns IoT platform APIs
// via the X-Api-Token header.
package iottoken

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
	DefaultIssuer      = "ai-harns-twin"
	DefaultAudience    = "harns-iot"
	DefaultTTL         = 60 * time.Minute
	KeyDerivationLabel = "harns-iot-api-token-v1"
)

func SigningKey(secret string) []byte {
	mac := hmac.New(sha256.New, []byte(secret))
	_, _ = mac.Write([]byte(KeyDerivationLabel))
	return mac.Sum(nil)
}

func Sign(clientID, clientSecret string) (string, error) {
	clientID = strings.TrimSpace(clientID)
	clientSecret = strings.TrimSpace(clientSecret)
	if clientID == "" {
		return "", fmt.Errorf("harns iot clientId is required for the api token")
	}
	if clientSecret == "" {
		return "", fmt.Errorf("harns iot clientSecret is required for the api token")
	}
	now := time.Now()
	claims := jwt.RegisteredClaims{
		Issuer:    DefaultIssuer,
		Subject:   clientID,
		Audience:  jwt.ClaimStrings{DefaultAudience},
		IssuedAt:  jwt.NewNumericDate(now),
		NotBefore: jwt.NewNumericDate(now.Add(-time.Minute)),
		ExpiresAt: jwt.NewNumericDate(now.Add(DefaultTTL)),
	}
	return jwt.NewWithClaims(jwt.SigningMethodHS256, claims).SignedString(SigningKey(clientSecret))
}
