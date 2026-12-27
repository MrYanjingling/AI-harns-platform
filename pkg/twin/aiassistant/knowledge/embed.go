// Package knowledge embeds the Twin AI knowledge base into the backend binary.
package knowledge

import "embed"

//go:embed all:*
var FS embed.FS
