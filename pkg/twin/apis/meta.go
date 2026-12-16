package apis

import (
	"crypto/rand"
	"time"

	"github.com/oklog/ulid/v2"
)

// Meta holds common persistence fields shared across entities.
type Meta struct {
	ID          string    `json:"id"`
	Version     int64     `json:"version"`
	CreatedUser string    `json:"createdUser"`
	UpdatedUser string    `json:"updatedUser"`
	CreatedTime time.Time `json:"createdTime"`
	UpdatedTime time.Time `json:"updatedTime"`
}

// NewID generates a lexicographically sortable ULID.
func NewID() string {
	return ulid.MustNew(ulid.Timestamp(time.Now()), rand.Reader).String()
}
