package options

import (
	"fmt"
	"os"
	"strconv"
	"strings"
)

// ApplyEnvOverrides applies container/runtime environment overrides.
// Precedence: CLI flags > environment variables > config.yaml > defaults.
func ApplyEnvOverrides(o *Options, portFlagChanged bool) error {
	if o == nil {
		return nil
	}
	if raw, ok := os.LookupEnv("PORT"); ok && !portFlagChanged {
		value := strings.TrimPrefix(strings.TrimSpace(raw), ":")
		if value != "" {
			port, err := strconv.Atoi(value)
			if err != nil || port < 1 || port > 65535 {
				return fmt.Errorf("PORT must be an integer between 1 and 65535, got %q", raw)
			}
			o.Port = strconv.Itoa(port)
		}
	}
	if raw, ok := os.LookupEnv("LOG_VERBOSITY"); ok {
		value := strings.TrimSpace(raw)
		if value != "" {
			verbosity, err := strconv.Atoi(value)
			if err != nil || verbosity < 0 {
				return fmt.Errorf("LOG_VERBOSITY must be a non-negative integer, got %q", raw)
			}
			o.Logging.Verbosity = verbosity
		}
	}
	return nil
}
