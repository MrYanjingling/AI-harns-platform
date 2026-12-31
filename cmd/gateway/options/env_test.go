package options

import (
	"testing"
)

func TestApplyEnvOverrides(t *testing.T) {
	o := NewDefaultOptions()
	o.Port = "32200"
	o.Logging.Verbosity = 2

	t.Setenv("PORT", "32201")
	t.Setenv("LOG_VERBOSITY", "4")
	if err := ApplyEnvOverrides(o, false); err != nil {
		t.Fatalf("apply env overrides: %v", err)
	}
	if o.Port != "32201" || o.Logging.Verbosity != 4 {
		t.Fatalf("unexpected overridden options: port=%q verbosity=%d", o.Port, o.Logging.Verbosity)
	}

	// CLI flag wins over PORT environment variable.
	o = NewDefaultOptions()
	o.Port = "32202"
	if err := ApplyEnvOverrides(o, true); err != nil {
		t.Fatalf("apply env overrides with flag: %v", err)
	}
	if o.Port != "32202" {
		t.Fatalf("expected CLI port to win, got %q", o.Port)
	}

	t.Setenv("PORT", "abc")
	if err := ApplyEnvOverrides(NewDefaultOptions(), false); err == nil {
		t.Fatal("expected invalid PORT to fail")
	}
	t.Setenv("PORT", "32200")
	t.Setenv("LOG_VERBOSITY", "-1")
	if err := ApplyEnvOverrides(NewDefaultOptions(), false); err == nil {
		t.Fatal("expected invalid LOG_VERBOSITY to fail")
	}
}
