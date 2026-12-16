// Package hgtoken signs short-lived RS256 JWTs for calling Harns Gateway
// third-party APIs via the X-Api-Token header.
package hgtoken

import (
	"crypto/rsa"
	"crypto/x509"
	"encoding/pem"
	"fmt"
	"os"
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
	DefaultTTL = time.Hour
)

// Signer signs Harns Gateway API tokens with an RSA private key.
type Signer struct {
	key     *rsa.PrivateKey
	issuer  string
	subject string
	ttl     time.Duration
}

// NewSigner loads the RSA private key (PKCS1 or PKCS8 PEM) and builds a signer.
func NewSigner(privateKeyFile, issuer string, ttl time.Duration) (*Signer, error) {
	path := strings.TrimSpace(privateKeyFile)
	if path == "" {
		return nil, fmt.Errorf("harns gateway api token private key file is empty")
	}
	key, err := LoadPrivateKey(path)
	if err != nil {
		return nil, err
	}
	if ttl <= 0 {
		ttl = DefaultTTL
	}
	issuer = strings.TrimSpace(issuer)
	if issuer == "" {
		issuer = DefaultIssuer
	}
	return &Signer{
		key:     key,
		issuer:  issuer,
		subject: DefaultSubject,
		ttl:     ttl,
	}, nil
}

// TTL returns the token validity configured for this signer.
func (s *Signer) TTL() time.Duration {
	if s == nil || s.ttl <= 0 {
		return DefaultTTL
	}
	return s.ttl
}

// Sign issues an RS256 token whose audience is the target gateway id.
func (s *Signer) Sign(audience string) (string, error) {
	if s == nil || s.key == nil {
		return "", fmt.Errorf("harns gateway token signer is not configured")
	}
	audience = strings.TrimSpace(audience)
	if audience == "" {
		return "", fmt.Errorf("harns gateway id is required for the api token audience")
	}
	now := time.Now()
	claims := jwt.RegisteredClaims{
		Issuer:    s.issuer,
		Subject:   s.subject,
		Audience:  jwt.ClaimStrings{audience},
		IssuedAt:  jwt.NewNumericDate(now),
		NotBefore: jwt.NewNumericDate(now.Add(-time.Minute)),
		ExpiresAt: jwt.NewNumericDate(now.Add(s.ttl)),
	}
	return jwt.NewWithClaims(jwt.SigningMethodRS256, claims).SignedString(s.key)
}

// LoadPrivateKey reads a PEM encoded RSA private key (PKCS1 or PKCS8).
func LoadPrivateKey(path string) (*rsa.PrivateKey, error) {
	data, err := os.ReadFile(path)
	if err != nil {
		return nil, fmt.Errorf("read api token private key: %w", err)
	}
	block, _ := pem.Decode(data)
	if block == nil {
		return nil, fmt.Errorf("decode api token private key: no PEM block found")
	}
	if key, err := x509.ParsePKCS8PrivateKey(block.Bytes); err == nil {
		rsaKey, ok := key.(*rsa.PrivateKey)
		if !ok {
			return nil, fmt.Errorf("api token private key is not RSA")
		}
		return rsaKey, nil
	}
	key, err := x509.ParsePKCS1PrivateKey(block.Bytes)
	if err != nil {
		return nil, fmt.Errorf("parse api token private key: %w", err)
	}
	return key, nil
}
