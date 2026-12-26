package app

import (
	"testing"

	"harns-platform/cmd/gateway/options"
)

func TestStartupAccessURLs(t *testing.T) {
	o := options.NewDefaultOptions()
	o.Port = ":32200"
	urls := startupAccessURLs(o)
	if len(urls) == 0 || urls[0] != "http://127.0.0.1:32200" {
		t.Fatalf("unexpected startup URLs: %v", urls)
	}

	o.Port = "8443"
	o.CertFile = "cert.pem"
	o.KeyFile = "key.pem"
	urls = startupAccessURLs(o)
	if len(urls) == 0 || urls[0] != "https://127.0.0.1:8443" {
		t.Fatalf("unexpected TLS startup URLs: %v", urls)
	}
}
