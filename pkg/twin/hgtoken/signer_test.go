package hgtoken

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

func writePrivateKey(t *testing.T, key *rsa.PrivateKey) string {
	t.Helper()
	der, err := x509.MarshalPKCS8PrivateKey(key)
	require.NoError(t, err)
	path := filepath.Join(t.TempDir(), "api-token-private.pem")
	require.NoError(t, os.WriteFile(path, pem.EncodeToMemory(&pem.Block{
		Type:  "PRIVATE KEY",
		Bytes: der,
	}), 0o600))
	return path
}

func TestSignProducesVerifiableToken(t *testing.T) {
	key, err := rsa.GenerateKey(rand.Reader, 2048)
	require.NoError(t, err)
	signer, err := NewSigner(writePrivateKey(t, key), "harns", time.Minute)
	require.NoError(t, err)

	token, err := signer.Sign("gateway-1")
	require.NoError(t, err)

	claims := &jwt.RegisteredClaims{}
	parsed, err := jwt.ParseWithClaims(token, claims, func(token *jwt.Token) (interface{}, error) {
		assert.Equal(t, jwt.SigningMethodRS256.Alg(), token.Method.Alg())
		return &key.PublicKey, nil
	}, jwt.WithValidMethods([]string{jwt.SigningMethodRS256.Alg()}), jwt.WithAudience("gateway-1"))
	require.NoError(t, err)
	require.True(t, parsed.Valid)
	assert.Equal(t, "harns", claims.Issuer)
	assert.Equal(t, DefaultSubject, claims.Subject)
	assert.Contains(t, claims.Audience, "gateway-1")
}

func TestSignRequiresAudience(t *testing.T) {
	key, err := rsa.GenerateKey(rand.Reader, 2048)
	require.NoError(t, err)
	signer, err := NewSigner(writePrivateKey(t, key), "", 0)
	require.NoError(t, err)

	_, err = signer.Sign("")
	require.Error(t, err)
}

func TestNewSignerRejectsMissingFile(t *testing.T) {
	_, err := NewSigner("", "", 0)
	require.Error(t, err)
}
