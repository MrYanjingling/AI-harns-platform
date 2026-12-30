package guard

import (
	"testing"
	"time"

	"harns-platform/pkg/twinruntime/store"
)

func TestValidateAndMatchIPWhitelist(t *testing.T) {
	norm, err := ValidateIPWhitelist(" 192.168.1.10, 10.20.0.0/16 \n ::1 ")
	if err != nil {
		t.Fatalf("ValidateIPWhitelist failed: %v", err)
	}
	if norm != "192.168.1.10,10.20.0.0/16,::1" {
		t.Fatalf("unexpected normalized whitelist: %q", norm)
	}

	if _, err := ValidateIPWhitelist("192.168.1.999"); err == nil {
		t.Fatalf("expected error for invalid IP")
	}
	if _, err := ValidateIPWhitelist("10.0.0.1/99"); err == nil {
		t.Fatalf("expected error for invalid CIDR")
	}

	tests := []struct {
		clientIP  string
		whitelist string
		want      bool
	}{
		{"203.0.113.5", "", true},
		{"192.168.1.10", norm, true},
		{"192.168.1.10:54321", norm, true},
		{"10.20.99.254", norm, true},
		{"10.21.0.1", norm, false},
		{"::1", norm, true},
		{"not-an-ip", norm, false},
	}
	for _, tc := range tests {
		if got := MatchIPWhitelist(tc.clientIP, tc.whitelist); got != tc.want {
			t.Errorf("MatchIPWhitelist(%q, %q) = %v, want %v", tc.clientIP, tc.whitelist, got, tc.want)
		}
	}
}

func TestSignerIssueAndParseToken(t *testing.T) {
	signer, err := NewSigner("0123456789abcdef0123456789abcdef", nil)
	if err != nil {
		t.Fatalf("NewSigner: %v", err)
	}
	soon := time.Now().UTC().Add(5 * time.Minute)
	link := &store.PublishLink{
		ID:            "link-1",
		SceneID:       "scene-1",
		PublishCode:   "p_abc123",
		PolicyVersion: 3,
		AllowControl:  true,
		ExpiresAt:     &soon,
		Enabled:       true,
	}
	tok, exp, err := signer.IssueToken(link)
	if err != nil {
		t.Fatalf("IssueToken: %v", err)
	}
	if !exp.Equal(soon) {
		t.Fatalf("expected token expiry capped at link.ExpiresAt (%v), got %v", soon, exp)
	}
	claims, err := signer.ParseToken(tok)
	if err != nil {
		t.Fatalf("ParseToken: %v", err)
	}
	if claims.LinkID != "link-1" || claims.PolicyVersion != 3 || !claims.AllowControl || claims.EntrySceneID != "scene-1" {
		t.Fatalf("unexpected claims: %+v", claims)
	}
}
