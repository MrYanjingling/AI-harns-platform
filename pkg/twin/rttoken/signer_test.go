package rttoken

import (
	"testing"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestSignProducesVerifiableToken(t *testing.T) {
	token, err := Sign("rt-1", "runtime-secret")
	require.NoError(t, err)
	claims := &jwt.RegisteredClaims{}
	parsed, err := jwt.ParseWithClaims(token, claims, func(token *jwt.Token) (any, error) {
		assert.Equal(t, jwt.SigningMethodHS256.Alg(), token.Method.Alg())
		return SigningKey("runtime-secret"), nil
	}, jwt.WithValidMethods([]string{jwt.SigningMethodHS256.Alg()}), jwt.WithAudience("rt-1"), jwt.WithIssuer(DefaultIssuer))
	require.NoError(t, err)
	require.True(t, parsed.Valid)
	assert.Equal(t, DefaultSubject, claims.Subject)
	assert.WithinDuration(t, time.Now().Add(DefaultTTL), claims.ExpiresAt.Time, time.Minute)
}

func TestSignRequiresRuntimeIDAndSecret(t *testing.T) {
	_, err := Sign("", "secret")
	require.Error(t, err)
	_, err = Sign("rt-1", "")
	require.Error(t, err)
}
