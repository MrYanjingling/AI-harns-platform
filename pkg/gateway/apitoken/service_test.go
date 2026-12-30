package apitoken

import (
	"testing"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func newTestService(t *testing.T, audience string) *Service {
	t.Helper()
	service, err := NewService(Options{Secret: "gateway-secret", Audience: audience})
	require.NoError(t, err)
	return service
}

func signClaims(t *testing.T, secret string, claims *Claims) string {
	t.Helper()
	token, err := jwt.NewWithClaims(jwt.SigningMethodHS256, claims).SignedString(signingKey(secret))
	require.NoError(t, err)
	return token
}

func validClaims(audience string) *Claims {
	now := time.Now()
	return &Claims{
		RegisteredClaims: jwt.RegisteredClaims{
			Subject:   "partner-1",
			Audience:  jwt.ClaimStrings{audience},
			IssuedAt:  jwt.NewNumericDate(now),
			ExpiresAt: jwt.NewNumericDate(now.Add(time.Minute)),
		},
		Name: "partner",
	}
}

func TestVerifyAcceptsValidToken(t *testing.T) {
	service := newTestService(t, "gateway-1")
	token := signClaims(t, "gateway-secret", validClaims("gateway-1"))

	claims, err := service.Verify(token)
	require.NoError(t, err)
	assert.Equal(t, "partner-1", claims.Subject)
}

func TestVerifyRejectsWrongSecret(t *testing.T) {
	service := newTestService(t, "gateway-1")
	token := signClaims(t, "other-secret", validClaims("gateway-1"))

	_, err := service.Verify(token)
	require.ErrorIs(t, err, ErrInvalid)
}

func TestVerifyRejectsWrongAudience(t *testing.T) {
	service := newTestService(t, "gateway-1")
	token := signClaims(t, "gateway-secret", validClaims("gateway-2"))

	_, err := service.Verify(token)
	require.ErrorIs(t, err, ErrInvalid)
}

func TestVerifyRejectsExpiredToken(t *testing.T) {
	service := newTestService(t, "gateway-1")
	claims := validClaims("gateway-1")
	claims.ExpiresAt = jwt.NewNumericDate(time.Now().Add(-time.Minute))
	claims.NotBefore = nil
	token := signClaims(t, "gateway-secret", claims)

	_, err := service.Verify(token)
	require.ErrorIs(t, err, ErrInvalid)
}

func TestVerifyRejectsTamperedToken(t *testing.T) {
	service := newTestService(t, "gateway-1")
	token := signClaims(t, "gateway-secret", validClaims("gateway-1"))

	_, err := service.Verify(token + "x")
	require.Error(t, err)
}

func TestVerifyRejectsMissingSubject(t *testing.T) {
	service := newTestService(t, "gateway-1")
	claims := validClaims("gateway-1")
	claims.Subject = ""
	token := signClaims(t, "gateway-secret", claims)

	_, err := service.Verify(token)
	require.ErrorIs(t, err, ErrInvalid)
}

func TestNewServiceRequiresSecret(t *testing.T) {
	_, err := NewService(Options{Audience: "gateway-1"})
	require.Error(t, err)
}
