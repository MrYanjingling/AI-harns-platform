package hgtoken

import (
	"testing"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestSignProducesVerifiableToken(t *testing.T) {
	token, err := Sign("gateway-1", "gateway-secret")
	require.NoError(t, err)

	claims := &jwt.RegisteredClaims{}
	parsed, err := jwt.ParseWithClaims(token, claims, func(token *jwt.Token) (interface{}, error) {
		assert.Equal(t, jwt.SigningMethodHS256.Alg(), token.Method.Alg())
		return SigningKey("gateway-secret"), nil
	}, jwt.WithValidMethods([]string{jwt.SigningMethodHS256.Alg()}), jwt.WithAudience("gateway-1"))
	require.NoError(t, err)
	require.True(t, parsed.Valid)
	assert.Equal(t, DefaultIssuer, claims.Issuer)
	assert.Equal(t, DefaultSubject, claims.Subject)
	assert.Contains(t, claims.Audience, "gateway-1")
	assert.WithinDuration(t, time.Now().Add(DefaultTTL), claims.ExpiresAt.Time, time.Minute)
}

func TestSignRequiresGatewayIDAndSecret(t *testing.T) {
	_, err := Sign("", "gateway-secret")
	require.Error(t, err)
	_, err = Sign("gateway-1", "")
	require.Error(t, err)
}

func TestSignUsesSecret(t *testing.T) {
	token, err := Sign("gateway-1", "gateway-secret")
	require.NoError(t, err)

	claims := &jwt.RegisteredClaims{}
	parsed, err := jwt.ParseWithClaims(token, claims, func(token *jwt.Token) (interface{}, error) {
		return SigningKey("other-secret"), nil
	}, jwt.WithValidMethods([]string{jwt.SigningMethodHS256.Alg()}), jwt.WithAudience("gateway-1"))
	require.Error(t, err)
	assert.False(t, parsed != nil && parsed.Valid)
}
