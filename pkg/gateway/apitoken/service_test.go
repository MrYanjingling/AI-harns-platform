package apitoken

import (
	"crypto/rand"
	"crypto/rsa"
	"crypto/x509"
	"encoding/pem"
	"os"
	"path/filepath"
	"testing"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func newTestService(t *testing.T, audience string) (*Service, *rsa.PrivateKey) {
	t.Helper()
	privateKey, err := rsa.GenerateKey(rand.Reader, 2048)
	require.NoError(t, err)
	der, err := x509.MarshalPKIXPublicKey(&privateKey.PublicKey)
	require.NoError(t, err)
	publicPath := filepath.Join(t.TempDir(), "api-public.pem")
	require.NoError(t, os.WriteFile(publicPath, pem.EncodeToMemory(&pem.Block{
		Type:  "PUBLIC KEY",
		Bytes: der,
	}), 0o600))
	service, err := NewService(Options{PublicKeyFile: publicPath, Audience: audience})
	require.NoError(t, err)
	return service, privateKey
}

func signClaims(t *testing.T, key *rsa.PrivateKey, claims *Claims) string {
	t.Helper()
	token, err := jwt.NewWithClaims(jwt.SigningMethodRS256, claims).SignedString(key)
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
	service, key := newTestService(t, "gateway-1")
	token := signClaims(t, key, validClaims("gateway-1"))

	claims, err := service.Verify(token)
	require.NoError(t, err)
	assert.Equal(t, "partner-1", claims.Subject)
}

func TestVerifyRejectsWrongAudience(t *testing.T) {
	service, key := newTestService(t, "gateway-1")
	token := signClaims(t, key, validClaims("gateway-2"))

	_, err := service.Verify(token)
	require.ErrorIs(t, err, ErrInvalid)
}

func TestVerifyRejectsExpiredToken(t *testing.T) {
	service, key := newTestService(t, "gateway-1")
	claims := validClaims("gateway-1")
	claims.ExpiresAt = jwt.NewNumericDate(time.Now().Add(-time.Minute))
	claims.NotBefore = nil
	token := signClaims(t, key, claims)

	_, err := service.Verify(token)
	require.ErrorIs(t, err, ErrInvalid)
}

func TestVerifyRejectsTamperedToken(t *testing.T) {
	service, key := newTestService(t, "gateway-1")
	token := signClaims(t, key, validClaims("gateway-1"))

	_, err := service.Verify(token + "x")
	require.Error(t, err)
}

func TestVerifyRejectsMissingSubject(t *testing.T) {
	service, key := newTestService(t, "gateway-1")
	claims := validClaims("gateway-1")
	claims.Subject = ""
	token := signClaims(t, key, claims)

	_, err := service.Verify(token)
	require.ErrorIs(t, err, ErrInvalid)
}
