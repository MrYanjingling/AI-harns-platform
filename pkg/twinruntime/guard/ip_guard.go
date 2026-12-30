package guard

import (
	"fmt"
	"net"
	"strings"
)

// SplitWhitelistEntries splits a raw IP whitelist string (comma, semicolon, whitespace, or newline separated)
// into trimmed, non-empty rule tokens.
func SplitWhitelistEntries(raw string) []string {
	if strings.TrimSpace(raw) == "" {
		return nil
	}
	fields := strings.FieldsFunc(raw, func(r rune) bool {
		switch r {
		case ',', ';', ' ', '\t', '\r', '\n':
			return true
		default:
			return false
		}
	})
	out := make([]string, 0, len(fields))
	for _, f := range fields {
		if trimmed := strings.TrimSpace(f); trimmed != "" {
			out = append(out, trimmed)
		}
	}
	return out
}

// ValidateIPWhitelist checks that every entry in raw is a valid IPv4/IPv6 address or CIDR prefix,
// and returns a normalized comma-separated whitelist string.
func ValidateIPWhitelist(raw string) (string, error) {
	entries := SplitWhitelistEntries(raw)
	if len(entries) == 0 {
		return "", nil
	}
	normalized := make([]string, 0, len(entries))
	seen := make(map[string]struct{}, len(entries))
	for _, entry := range entries {
		if strings.Contains(entry, "/") {
			_, ipNet, err := net.ParseCIDR(entry)
			if err != nil {
				return "", fmt.Errorf("无效的 CIDR 网段 %q", entry)
			}
			canon := ipNet.String()
			if _, dup := seen[canon]; !dup {
				seen[canon] = struct{}{}
				normalized = append(normalized, canon)
			}
			continue
		}
		ip := net.ParseIP(entry)
		if ip == nil {
			return "", fmt.Errorf("无效的 IP 地址 %q", entry)
		}
		canon := ip.String()
		if _, dup := seen[canon]; !dup {
			seen[canon] = struct{}{}
			normalized = append(normalized, canon)
		}
	}
	return strings.Join(normalized, ","), nil
}

// MatchIPWhitelist checks whether clientIP satisfies whitelist.
// An empty whitelist allows all client IPs.
func MatchIPWhitelist(clientIP string, whitelist string) bool {
	entries := SplitWhitelistEntries(whitelist)
	if len(entries) == 0 {
		return true
	}
	trimmedClient := strings.TrimSpace(clientIP)
	if host, _, err := net.SplitHostPort(trimmedClient); err == nil {
		trimmedClient = host
	}
	parsedClient := net.ParseIP(trimmedClient)
	if parsedClient == nil {
		return false
	}
	for _, entry := range entries {
		if strings.Contains(entry, "/") {
			_, ipNet, err := net.ParseCIDR(entry)
			if err == nil && ipNet.Contains(parsedClient) {
				return true
			}
			continue
		}
		if ruleIP := net.ParseIP(entry); ruleIP != nil && ruleIP.Equal(parsedClient) {
			return true
		}
	}
	return false
}
