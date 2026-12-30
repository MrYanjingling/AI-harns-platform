package datasource

import (
	"fmt"
	"net"
	"strconv"
	"strings"
)

// ParseHostPort parses "host:port" or a bare "host" using defaultPort when no port is supplied.
func ParseHostPort(raw string, defaultPort int) (string, int, error) {
	value := strings.TrimSpace(raw)
	if value == "" {
		return "", 0, fmt.Errorf("address is empty")
	}
	if host, portText, err := net.SplitHostPort(value); err == nil {
		host = strings.TrimSpace(host)
		if host == "" {
			return "", 0, fmt.Errorf("host is empty")
		}
		port, convErr := strconv.Atoi(strings.TrimSpace(portText))
		if convErr != nil || port <= 0 || port > 65535 {
			return "", 0, fmt.Errorf("invalid port %q", portText)
		}
		return host, port, nil
	}
	host := strings.Trim(strings.TrimSpace(value), "[]")
	if host == "" {
		return "", 0, fmt.Errorf("host is empty")
	}
	if defaultPort <= 0 {
		return "", 0, fmt.Errorf("default port is invalid")
	}
	return host, defaultPort, nil
}

// NormalizeAddress normalizes one host[:port] address into host:port form.
func NormalizeAddress(raw string, defaultPort int) (string, error) {
	host, port, err := ParseHostPort(raw, defaultPort)
	if err != nil {
		return "", err
	}
	return net.JoinHostPort(host, strconv.Itoa(port)), nil
}

// NormalizeAddressList parses, normalizes, and deduplicates a list of host[:port] addresses.
func NormalizeAddressList(raw []string, defaultPort int) ([]string, error) {
	seen := make(map[string]struct{})
	out := make([]string, 0, len(raw))
	for _, entry := range raw {
		parts := strings.FieldsFunc(entry, func(r rune) bool {
			return r == ',' || r == ';' || r == '\n' || r == '\r'
		})
		for _, part := range parts {
			part = strings.TrimSpace(part)
			if part == "" {
				continue
			}
			normalized, err := NormalizeAddress(part, defaultPort)
			if err != nil {
				return nil, err
			}
			if _, ok := seen[normalized]; ok {
				continue
			}
			seen[normalized] = struct{}{}
			out = append(out, normalized)
		}
	}
	if len(out) == 0 {
		return nil, fmt.Errorf("address list is empty")
	}
	return out, nil
}
