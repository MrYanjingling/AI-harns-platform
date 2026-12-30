package bundle

import (
	"encoding/json"
	"strings"
	"testing"

	"harns-platform/pkg/twin/datasource"
)

func TestCloneDatasourceScrubsTLSClientKeyOnly(t *testing.T) {
	ds := &datasource.Datasource{
		ID:     "ds-tls",
		Name:   "tls",
		Type:   "http",
		Config: json.RawMessage(`{"baseUrl":"https://example.com","tls":{"enabled":true,"caCert":"CA-PUBLIC","clientCert":"CERT-PUBLIC","clientKey":"PRIVATE-KEY"}}`),
	}
	scrubbed := cloneDatasource(ds, false)
	cfg := string(scrubbed.Config)
	if strings.Contains(cfg, "PRIVATE-KEY") {
		t.Fatalf("expected clientKey scrubbed: %s", cfg)
	}
	if !strings.Contains(cfg, "CA-PUBLIC") || !strings.Contains(cfg, "CERT-PUBLIC") {
		t.Fatalf("expected public certificates retained: %s", cfg)
	}
	withCreds := cloneDatasource(ds, true)
	if !strings.Contains(string(withCreds.Config), "PRIVATE-KEY") {
		t.Fatalf("expected credentials included to keep clientKey")
	}
}
