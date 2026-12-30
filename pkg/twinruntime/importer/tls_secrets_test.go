package importer

import (
	"encoding/json"
	"strings"
	"testing"
)

func TestTLSClientKeySecretMaskAndMerge(t *testing.T) {
	raw := json.RawMessage(`{"tls":{"enabled":true,"caCert":"CA-PUBLIC","clientCert":"CERT-PUBLIC","clientKey":"PRIVATE-KEY"}}`)
	masked := MaskSensitiveConfig(raw)
	s := string(masked)
	if strings.Contains(s, "PRIVATE-KEY") || !strings.Contains(s, "CA-PUBLIC") || !strings.Contains(s, "CERT-PUBLIC") {
		t.Fatalf("unexpected masked config: %s", s)
	}
	if !strings.Contains(s, MaskPlaceholder) {
		t.Fatalf("expected mask placeholder: %s", s)
	}
	existing := json.RawMessage(`{"tls":{"clientKey":"KEEP-KEY","caCert":"OLD-CA"}}`)
	incoming := json.RawMessage(`{"tls":{"clientKey":"","caCert":"NEW-CA"}}`)
	merged := MergeRetainedSecrets(existing, incoming, true)
	if !strings.Contains(string(merged), "KEEP-KEY") || !strings.Contains(string(merged), "NEW-CA") {
		t.Fatalf("expected nested clientKey retained: %s", merged)
	}
}
