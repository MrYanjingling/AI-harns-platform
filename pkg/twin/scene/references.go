package scene

import (
	"bytes"
	"encoding/json"
	"sort"
	"strings"
)

// ExtractDatasetIDs returns the deduplicated dataset IDs referenced by a scene document.
func ExtractDatasetIDs(raw []byte) []string {
	if len(bytes.TrimSpace(raw)) == 0 {
		return nil
	}
	dec := json.NewDecoder(bytes.NewReader(raw))
	dec.UseNumber()
	var root any
	if err := dec.Decode(&root); err != nil {
		return nil
	}
	sceneObj, ok := root.(map[string]any)
	if !ok {
		return nil
	}

	connToDataset := make(map[string]string)
	if conns, ok := sceneObj["connections"].([]any); ok {
		for _, rawConn := range conns {
			conn, ok := rawConn.(map[string]any)
			if !ok {
				continue
			}
			datasetID := asString(conn["datasetId"])
			if datasetID == "" {
				continue
			}
			connToDataset[datasetID] = datasetID
			if id := asString(conn["id"]); id != "" {
				connToDataset[id] = datasetID
			}
			if name := asString(conn["name"]); name != "" {
				connToDataset[name] = datasetID
			}
		}
	}

	seen := make(map[string]struct{})
	add := func(rawRef string) {
		ref := strings.TrimSpace(rawRef)
		if ref == "" {
			return
		}
		if mapped, ok := connToDataset[ref]; ok && mapped != "" {
			ref = mapped
		}
		seen[ref] = struct{}{}
	}

	var walk func(any)
	walk = func(node any) {
		switch v := node.(type) {
		case []any:
			for _, item := range v {
				walk(item)
			}
		case map[string]any:
			if ref := asString(v["datasetId"]); ref != "" {
				add(ref)
			}
			actionType := asString(v["type"])
			params, _ := v["params"].(map[string]any)
			switch actionType {
			case "showPanel2d", "panelControl":
				if params != nil {
					if ref := asString(params["queryId"]); ref != "" {
						add(ref)
					}
				}
			case "queryControl", "interfaceControl":
				if ref := asString(v["url"]); ref != "" {
					add(ref)
				}
				if params != nil {
					if ref := asString(params["connectionId"]); ref != "" {
						add(ref)
					}
					if ref := asString(params["queryId"]); ref != "" {
						add(ref)
					}
				}
			case "issuingControl":
				source := params
				if source == nil {
					source = v
				}
				if ref := asString(source["httpQueryId"]); ref != "" {
					add(ref)
				}
				if ref := asString(source["datasetId"]); ref != "" {
					add(ref)
				} else if ref := asString(source["dataset"]); ref != "" {
					add(ref)
				}
			}
			for _, child := range v {
				walk(child)
			}
		}
	}
	walk(sceneObj)

	ids := make([]string, 0, len(seen))
	for id := range seen {
		ids = append(ids, id)
	}
	sort.Strings(ids)
	return ids
}

func asString(v any) string {
	s, _ := v.(string)
	return s
}
