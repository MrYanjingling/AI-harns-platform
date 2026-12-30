package licensemgr

import (
	"errors"
	"time"

	"github.com/golang-jwt/jwt/v5"
)

const (
	LicenseRecordID = "license"
	Issuer          = "harns-license"

	StatusUnauthorized = "unauthorized"
	StatusAuthorized   = "authorized"
	StatusExpired      = "expired"

	DefaultTrialMaxDashboard = 1
	DefaultTrialMaxScada     = 1
	DefaultTrialMaxScene3D   = 0
	DefaultTrialDuration     = 30 * 24 * time.Hour
)

var (
	ErrInvalid              = errors.New("license invalid")
	ErrMismatch             = errors.New("license runtime mismatch")
	ErrExpired              = errors.New("license expired")
	ErrPublicKeyUnavailable = errors.New("license public key unavailable")
)

type Claims struct {
	jwt.RegisteredClaims
	RuntimeID           string    `json:"runtimeId"`
	Secret              string    `json:"secret"`
	MaxDashboard        *int      `json:"maxDashboard"`
	MaxScada            *int      `json:"maxScada"`
	MaxScene3D          *int      `json:"maxScene3D"`
	Contact             string    `json:"contact"`
	ContactEmail        string    `json:"contactEmail"`
	Company             string    `json:"company"`
	SoftwareRunDeadline time.Time `json:"softwareRunDeadline"`
}

func (c *Claims) DashboardLimit() int {
	if c == nil || c.MaxDashboard == nil {
		return 0
	}
	return *c.MaxDashboard
}
func (c *Claims) ScadaLimit() int {
	if c == nil || c.MaxScada == nil {
		return 0
	}
	return *c.MaxScada
}
func (c *Claims) Scene3DLimit() int {
	if c == nil || c.MaxScene3D == nil {
		return 0
	}
	return *c.MaxScene3D
}

type Info struct {
	MaxDashboard        int    `json:"maxDashboard"`
	MaxScada            int    `json:"maxScada"`
	MaxScene3D          int    `json:"maxScene3D"`
	Contact             string `json:"contact"`
	ContactEmail        string `json:"contactEmail"`
	Company             string `json:"company"`
	LicenseExpiresAt    string `json:"licenseExpiresAt"`
	SoftwareRunDeadline string `json:"softwareRunDeadline"`
}

type Status struct {
	Status  string `json:"status"`
	License *Info  `json:"license,omitempty"`
}

type ImportRequest struct {
	Data string `json:"data"`
}
