package migrations

import "embed"

// FS embeds all SQL migration files for startup schema migration.
//
//go:embed *.sql
var FS embed.FS
