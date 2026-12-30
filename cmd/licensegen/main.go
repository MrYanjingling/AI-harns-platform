package main

import (
	"crypto/rsa"
	"crypto/x509"
	_ "embed"
	"encoding/pem"
	"flag"
	"fmt"
	"os"
	"strings"
	"time"

	"github.com/golang-jwt/jwt/v5"

	"harns-platform/pkg/gateway/licensemgr"
	rtimelicensemgr "harns-platform/pkg/twinruntime/licensemgr"
)

//go:embed dev-private.pem
var devLicensePrivateKeyPEM string

func main() {
	var (
		licenseType         string
		privateKey          string
		gatewayID           string
		runtimeID           string
		secret              string
		maxVariable         int
		maxDashboard        int
		maxScada            int
		maxScene3D          int
		contact             string
		contactEmail        string
		company             string
		licenseExpiresAt    string
		softwareRunDeadline string
		output              string
	)
	flag.StringVar(&licenseType, "type", "gateway", "License type: gateway or runtime")
	flag.StringVar(&privateKey, "private-key", "", "RSA private key PEM file (PKCS8 or PKCS1)")
	flag.StringVar(&gatewayID, "gateway-id", "", "Gateway id")
	flag.StringVar(&runtimeID, "runtime-id", "", "Runtime id (runtime license)")
	flag.StringVar(&secret, "secret", "", "Gateway/Runtime secret")
	flag.IntVar(&maxVariable, "max-variable", 0, "Maximum variable count")
	flag.IntVar(&maxDashboard, "max-dashboard", 0, "Maximum dashboard count (runtime license)")
	flag.IntVar(&maxScada, "max-scada", 0, "Maximum scada count (runtime license)")
	flag.IntVar(&maxScene3D, "max-scene3d", 0, "Maximum 3D scene count (runtime license)")
	flag.StringVar(&contact, "contact", "", "License contact")
	flag.StringVar(&contactEmail, "contact-email", "", "License contact email")
	flag.StringVar(&company, "company", "", "License company")
	flag.StringVar(&licenseExpiresAt, "license-expires-at", "", "License expiration time (RFC3339)")
	flag.StringVar(&softwareRunDeadline, "software-run-deadline", "", "Software run deadline (RFC3339)")
	flag.StringVar(&output, "out", "", "Output file (default stdout)")
	flag.Parse()

	expiresAt, err := parseTime("--license-expires-at", licenseExpiresAt)
	if err != nil {
		fail(err.Error())
	}
	deadline, err := parseTime("--software-run-deadline", softwareRunDeadline)
	if err != nil {
		fail(err.Error())
	}

	licenseType = strings.ToLower(strings.TrimSpace(licenseType))
	var license string
	switch licenseType {
	case "gateway":
		var key *rsa.PrivateKey
		if strings.TrimSpace(privateKey) == "" {
			fmt.Fprintln(os.Stderr, "using embedded dev/test license private key")
			key, err = parsePrivateKeyPEM([]byte(devLicensePrivateKeyPEM))
		} else {
			key, err = licensemgr.LoadPrivateKey(privateKey)
		}
		if err != nil {
			fail(err.Error())
		}
		claims := &licensemgr.Claims{
			RegisteredClaims:    jwt.RegisteredClaims{ExpiresAt: jwt.NewNumericDate(expiresAt)},
			GatewayID:           strings.TrimSpace(gatewayID),
			Secret:              strings.TrimSpace(secret),
			MaxVariable:         maxVariable,
			Contact:             strings.TrimSpace(contact),
			ContactEmail:        strings.TrimSpace(contactEmail),
			Company:             strings.TrimSpace(company),
			SoftwareRunDeadline: deadline,
		}
		license, err = licensemgr.SignLicense(key, claims)
	case "runtime":
		var key *rsa.PrivateKey
		if strings.TrimSpace(privateKey) == "" {
			fmt.Fprintln(os.Stderr, "using embedded dev/test license private key")
			key, err = rtimelicensemgr.LoadPrivateKeyFromPEM(devLicensePrivateKeyPEM)
		} else {
			key, err = rtimelicensemgr.LoadPrivateKey(privateKey)
		}
		if err != nil {
			fail(err.Error())
		}
		d, sc, s3 := maxDashboard, maxScada, maxScene3D
		claims := &rtimelicensemgr.Claims{
			RegisteredClaims:    jwt.RegisteredClaims{ExpiresAt: jwt.NewNumericDate(expiresAt)},
			RuntimeID:           strings.TrimSpace(runtimeID),
			Secret:              strings.TrimSpace(secret),
			MaxDashboard:        &d,
			MaxScada:            &sc,
			MaxScene3D:          &s3,
			Contact:             strings.TrimSpace(contact),
			ContactEmail:        strings.TrimSpace(contactEmail),
			Company:             strings.TrimSpace(company),
			SoftwareRunDeadline: deadline,
		}
		license, err = rtimelicensemgr.SignLicense(key, claims)
	default:
		fail("--type must be gateway or runtime")
	}
	if err != nil {
		fail(err.Error())
	}

	if strings.TrimSpace(output) == "" {
		fmt.Println(license)
		return
	}
	if err := os.WriteFile(output, []byte(license+"\n"), 0o600); err != nil {
		fail(err.Error())
	}
}

func parsePrivateKeyPEM(data []byte) (*rsa.PrivateKey, error) {
	block, _ := pem.Decode(data)
	if block == nil {
		return nil, fmt.Errorf("invalid private key PEM")
	}
	if parsed, err := x509.ParsePKCS8PrivateKey(block.Bytes); err == nil {
		key, ok := parsed.(*rsa.PrivateKey)
		if !ok {
			return nil, fmt.Errorf("private key is not RSA")
		}
		return key, nil
	}
	return x509.ParsePKCS1PrivateKey(block.Bytes)
}

func parseTime(flagName, value string) (time.Time, error) {
	value = strings.TrimSpace(value)
	if value == "" {
		return time.Time{}, fmt.Errorf("%s is required", flagName)
	}
	parsed, err := time.Parse(time.RFC3339, value)
	if err != nil {
		return time.Time{}, fmt.Errorf("%s must use RFC3339: %w", flagName, err)
	}
	return parsed.UTC(), nil
}

func fail(message string) {
	fmt.Fprintln(os.Stderr, message)
	os.Exit(1)
}
