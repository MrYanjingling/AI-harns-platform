package importer

import (
	"encoding/json"
	"strings"
)

// MaskPlaceholder replaces non-empty secret strings when returning datasource configs to admin UIs.
const MaskPlaceholder = "******"

var sensitiveConfigKeys = map[string]bool{
	"password":        true,
	"passwd":          true,
	"pwd":             true,
	"token":           true,
	"apitoken":        true,
	"accesstoken":     true,
	"secret":          true,
	"secretkey":       true,
	"clientsecret":    true,
	"accesskeysecret": true,
	"saslpassword":    true,
	"authkey":         true,
	"privatekey":      true,
	"clientkey":       true,
	"authorization":   true,
}

func isSensitiveKey(k string) bool {
	norm := strings.ToLower(strings.ReplaceAll(strings.ReplaceAll(strings.TrimSpace(k), "_", ""), "-", ""))
	return sensitiveConfigKeys[norm]
}

// MaskSensitiveConfig replaces non-empty secret values in a datasource JSON config with MaskPlaceholder.
func MaskSensitiveConfig(raw json.RawMessage) json.RawMessage {
	if len(raw) == 0 {
		return json.RawMessage(`{}`)
	}
	var val any
	if err := json.Unmarshal(raw, &val); err != nil {
		return json.RawMessage(`{}`)
	}
	masked := maskNode(val)
	out, err := json.Marshal(masked)
	if err != nil {
		return json.RawMessage(`{}`)
	}
	return out
}

func maskNode(node any) any {
	switch v := node.(type) {
	case map[string]any:
		out := make(map[string]any, len(v))
		for k, item := range v {
			if isSensitiveKey(k) {
				if str, ok := item.(string); ok && str != "" {
					out[k] = MaskPlaceholder
				} else {
					out[k] = ""
				}
				continue
			}
			out[k] = maskNode(item)
		}
		return out
	case []any:
		out := make([]any, len(v))
		for i, item := range v {
			out[i] = maskNode(item)
		}
		return out
	default:
		return node
	}
}

// MergeRetainedSecrets merges retained secret fields from existingRaw into incomingRaw.
//   - Always restores existing secret when incoming secret equals MaskPlaceholder ("******").
//   - When keepWhenEmpty is true (e.g. importing a credential-free `.twinpkg`), also restores
//     existing secret when incoming secret is empty ("").
func MergeRetainedSecrets(existingRaw, incomingRaw json.RawMessage, keepWhenEmpty bool) json.RawMessage {
	if len(incomingRaw) == 0 {
		return json.RawMessage(`{}`)
	}
	if len(existingRaw) == 0 {
		return incomingRaw
	}
	var existingVal, incomingVal any
	if err := json.Unmarshal(existingRaw, &existingVal); err != nil {
		return incomingRaw
	}
	if err := json.Unmarshal(incomingRaw, &incomingVal); err != nil {
		return incomingRaw
	}
	merged := mergeSecretNodes(existingVal, incomingVal, keepWhenEmpty)
	out, err := json.Marshal(merged)
	if err != nil {
		return incomingRaw
	}
	return out
}

func mergeSecretNodes(existingNode, incomingNode any, keepWhenEmpty bool) any {
	incMap, incOK := incomingNode.(map[string]any)
	if !incOK {
		return incomingNode
	}
	exMap, _ := existingNode.(map[string]any)
	out := make(map[string]any, len(incMap))
	for k, incVal := range incMap {
		var exVal any
		if exMap != nil {
			exVal = exMap[k]
		}
		if isSensitiveKey(k) {
			incStr, _ := incVal.(string)
			exStr, _ := exVal.(string)
			if incStr == MaskPlaceholder || (keepWhenEmpty && incStr == "") {
				if exStr != "" && exStr != MaskPlaceholder {
					out[k] = exStr
					continue
				}
				if incStr == MaskPlaceholder {
					out[k] = ""
					continue
				}
			}
			out[k] = incVal
			continue
		}
		out[k] = mergeSecretNodes(exVal, incVal, keepWhenEmpty)
	}
	return out
}
