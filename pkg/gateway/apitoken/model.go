package apitoken

import (
	"errors"

	"github.com/golang-jwt/jwt/v5"
)

const (
	// HeaderName is the request header carrying a third-party API token.
	HeaderName = "X-Api-Token"
	// contextKey stores verified claims in the gin context.
	contextKey = "apitoken.claims"
)

var (
	// ErrMissing means no API token was provided.
	ErrMissing = errors.New("api token is missing")
	// ErrInvalid means the API token failed verification.
	ErrInvalid = errors.New("api token is invalid")
)

// Claims is the signed JWT payload of a third-party API token. The token is
// signed and verified with a key derived from the gateway communication secret.
type Claims struct {
	jwt.RegisteredClaims
	// Name is an optional human readable caller name.
	Name string `json:"name,omitempty"`
	// Scope is an optional permission scope for future authorization.
	Scope string `json:"scope,omitempty"`
}
