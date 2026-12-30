package datasource

import (
	"crypto/rand"
	"crypto/rsa"
	"crypto/x509"
	"crypto/x509/pkix"
	"encoding/json"
	"encoding/pem"
	"math/big"
	"strings"
	"testing"
	"time"
)

func makeTestTLSCert(t *testing.T, commonName string, isCA bool, notBefore, notAfter time.Time, parentCert *x509.Certificate, parentKey *rsa.PrivateKey) (string, string, *x509.Certificate, *rsa.PrivateKey) {
	t.Helper()
	key, err := rsa.GenerateKey(rand.Reader, 2048)
	if err != nil {
		t.Fatalf("generate key: %v", err)
	}
	serial, _ := rand.Int(rand.Reader, new(big.Int).Lsh(big.NewInt(1), 128))
	tmpl := &x509.Certificate{
		SerialNumber:          serial,
		Subject:               pkix.Name{CommonName: commonName},
		NotBefore:             notBefore,
		NotAfter:              notAfter,
		KeyUsage:              x509.KeyUsageDigitalSignature | x509.KeyUsageKeyEncipherment,
		ExtKeyUsage:           []x509.ExtKeyUsage{x509.ExtKeyUsageClientAuth, x509.ExtKeyUsageServerAuth},
		IsCA:                  isCA,
		BasicConstraintsValid: true,
	}
	if isCA {
		tmpl.KeyUsage |= x509.KeyUsageCertSign
	}
	signCert := tmpl
	signKey := key
	if parentCert != nil {
		signCert = tmpl
		signCert.Subject = pkix.Name{CommonName: commonName}
		parent := parentCert
		der, err := x509.CreateCertificate(rand.Reader, signCert, parent, &key.PublicKey, parentKey)
		if err != nil {
			t.Fatalf("create signed cert: %v", err)
		}
		cert, _ := x509.ParseCertificate(der)
		return string(pem.EncodeToMemory(&pem.Block{Type: "CERTIFICATE", Bytes: der})),
			string(pem.EncodeToMemory(&pem.Block{Type: "RSA PRIVATE KEY", Bytes: x509.MarshalPKCS1PrivateKey(key)})), cert, key
	}
	der, err := x509.CreateCertificate(rand.Reader, signCert, signCert, &signKey.PublicKey, signKey)
	if err != nil {
		t.Fatalf("create self-signed cert: %v", err)
	}
	cert, _ := x509.ParseCertificate(der)
	return string(pem.EncodeToMemory(&pem.Block{Type: "CERTIFICATE", Bytes: der})),
		string(pem.EncodeToMemory(&pem.Block{Type: "RSA PRIVATE KEY", Bytes: x509.MarshalPKCS1PrivateKey(key)})), cert, key
}

func TestTLSValidationAndBuildAndLegacyCompat(t *testing.T) {
	now := time.Now()
	caPEM, _, caCert, caKey := makeTestTLSCert(t, "test-ca", true, now.Add(-time.Hour), now.Add(24*time.Hour), nil, nil)
	clientPEM, clientKeyPEM, _, _ := makeTestTLSCert(t, "client", false, now.Add(-time.Hour), now.Add(24*time.Hour), caCert, caKey)
	expiredCertPEM, expiredKeyPEM, _, _ := makeTestTLSCert(t, "expired-client", false, now.Add(-48*time.Hour), now.Add(-time.Hour), caCert, caKey)

	if issues := ValidateTLSClientConfig(&TLSClientConfig{CACert: "not-pem"}); len(issues) == 0 || issues[0].Field != "config.tls.caCert" {
		t.Fatalf("expected invalid CA issue, got %+v", issues)
	}
	if issues := ValidateTLSClientConfig(&TLSClientConfig{MutualTLS: true, ClientCert: clientPEM}); len(issues) == 0 {
		t.Fatalf("expected missing client key issue")
	}
	if issues := ValidateTLSClientConfig(&TLSClientConfig{ClientCert: clientPEM, ClientKey: expiredKeyPEM}); len(issues) == 0 {
		t.Fatalf("expected expired client cert issue")
	}
	if issues := ValidateTLSClientConfig(&TLSClientConfig{ClientCert: expiredCertPEM, ClientKey: expiredKeyPEM}); len(issues) == 0 {
		t.Fatalf("expected expired cert issue")
	}
	valid := &TLSClientConfig{Enabled: true, SkipTLSVerify: true, ServerName: "pump.example.com", CACert: caPEM, MutualTLS: true, ClientCert: clientPEM, ClientKey: clientKeyPEM}
	if issues := ValidateTLSClientConfig(valid); len(issues) > 0 {
		t.Fatalf("expected valid TLS config, got %+v", issues)
	}
	built, err := BuildTLSConfig(valid)
	if err != nil {
		t.Fatalf("BuildTLSConfig: %v", err)
	}
	if built.RootCAs == nil || len(built.Certificates) != 1 || built.ServerName != "pump.example.com" || !built.InsecureSkipVerify {
		t.Fatalf("unexpected built tls config: %+v", built)
	}

}

func TestPreserveTLSClientKeyAndCustomHTTPTransportCache(t *testing.T) {
	existing := json.RawMessage(`{"tls":{"clientKey":"SECRET-KEY","caCert":"CA1"}}`)
	incomingMask := json.RawMessage(`{"tls":{"clientKey":"******","caCert":"CA2"}}`)
	merged := PreserveTLSClientKey(existing, incomingMask)
	if !strings.Contains(string(merged), "SECRET-KEY") {
		t.Fatalf("expected masked key retained, got %s", merged)
	}
	incomingEmpty := json.RawMessage(`{"tls":{"clientKey":"","caCert":"CA2"}}`)
	merged = PreserveTLSClientKey(existing, incomingEmpty)
	if !strings.Contains(string(merged), "SECRET-KEY") {
		t.Fatalf("expected empty key retained without clear flag, got %s", merged)
	}
	incomingClear := json.RawMessage(`{"tls":{"clientKey":"","caCert":"CA2","clearClientKey":true}}`)
	merged = PreserveTLSClientKey(existing, incomingClear)
	if strings.Contains(string(merged), "SECRET-KEY") || strings.Contains(string(merged), "clearClientKey") {
		t.Fatalf("expected explicit clear, got %s", merged)
	}
	incomingNew := json.RawMessage(`{"tls":{"clientKey":"NEW-KEY","caCert":"CA2"}}`)
	merged = PreserveTLSClientKey(existing, incomingNew)
	if !strings.Contains(string(merged), "NEW-KEY") || strings.Contains(string(merged), "SECRET-KEY") {
		t.Fatalf("expected new key, got %s", merged)
	}

	mgr := NewPoolManager()
	defer mgr.CloseAll()
	tr1, err := mgr.GetOrCreateHTTPTransport("ds-custom", HTTPConfig{BaseURL: "https://example.com", TLS: &TLSClientConfig{Enabled: true, SkipTLSVerify: true, ServerName: "example.com"}})
	if err != nil {
		t.Fatalf("GetOrCreateHTTPTransport: %v", err)
	}
	tr2, err := mgr.GetOrCreateHTTPTransport("ds-custom", HTTPConfig{BaseURL: "https://example.com", TLS: &TLSClientConfig{Enabled: true, SkipTLSVerify: true, ServerName: "example.com"}})
	if err != nil || tr1 != tr2 {
		t.Fatalf("expected cached custom transport reuse, err=%v", err)
	}
	if tr1 == SharedHTTPTransport(true) {
		t.Fatalf("custom TLS should not reuse shared insecure transport")
	}
	mgr.Evict("ds-custom")
	tr3, err := mgr.GetOrCreateHTTPTransport("ds-custom", HTTPConfig{BaseURL: "https://example.com", TLS: &TLSClientConfig{Enabled: true, SkipTLSVerify: true, ServerName: "example.com"}})
	if err != nil || tr3 == tr1 {
		t.Fatalf("expected new transport after eviction, err=%v", err)
	}
}
