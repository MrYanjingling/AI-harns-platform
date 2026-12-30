package licensemgr

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"strings"
	"sync"
	"time"

	"harns-platform/pkg/twin/logging"
)

type IdentityProvider func() (runtimeID, secret string, err error)
type InitTimeProvider func(context.Context) (time.Time, error)

type Service struct {
	store         *Store
	identity      IdentityProvider
	initTime      InitTimeProvider
	publicKeyFile string

	mu        sync.RWMutex
	claims    *Claims
	trialInfo *Info
}

func NewService(store *Store, identity IdentityProvider, publicKeyFile string) *Service {
	return &Service{store: store, identity: identity, publicKeyFile: strings.TrimSpace(publicKeyFile)}
}

func (s *Service) SetInitTimeProvider(provider InitTimeProvider) { s.initTime = provider }

func (s *Service) Load(ctx context.Context) error {
	defer logging.Trace("runtime.licensemgr.Load")()
	if s == nil || s.store == nil {
		return fmt.Errorf("license service store is nil")
	}
	s.loadTrialInfo(ctx)
	data, err := s.store.Get(ctx)
	if errors.Is(err, sql.ErrNoRows) {
		return nil
	}
	if err != nil {
		return err
	}
	claims, err := s.parseAndMatch(data)
	if err != nil {
		return err
	}
	s.mu.Lock()
	s.claims = claims
	s.mu.Unlock()
	return nil
}

func (s *Service) Import(ctx context.Context, data string) (*Status, error) {
	defer logging.Trace("runtime.licensemgr.Import", "dataLength", len(data))()
	data = strings.TrimSpace(data)
	if data == "" {
		return nil, fmt.Errorf("%w: license data is required", ErrInvalid)
	}
	claims, err := s.parseAndMatch(data)
	if err != nil {
		return nil, err
	}
	if err := ValidateForImport(claims, time.Now().UTC()); err != nil {
		return nil, err
	}
	if err := s.store.Save(ctx, data); err != nil {
		return nil, err
	}
	s.mu.Lock()
	s.claims = claims
	s.mu.Unlock()
	return &Status{Status: StatusAuthorized, License: claimsToInfo(claims)}, nil
}

func (s *Service) GetStatus() *Status {
	if s == nil {
		return &Status{Status: StatusUnauthorized}
	}
	s.mu.RLock()
	claims := s.claims
	s.mu.RUnlock()
	if claims == nil {
		return &Status{Status: StatusUnauthorized, License: s.ensureTrialInfo()}
	}
	if ValidateForImport(claims, time.Now().UTC()) != nil {
		return &Status{Status: StatusExpired, License: claimsToInfo(claims)}
	}
	return &Status{Status: StatusAuthorized, License: claimsToInfo(claims)}
}

func (s *Service) Limits() (maxDashboard, maxScada, maxScene3D int) {
	status := s.GetStatus()
	if status.License != nil {
		return status.License.MaxDashboard, status.License.MaxScada, status.License.MaxScene3D
	}
	return DefaultTrialMaxDashboard, DefaultTrialMaxScada, DefaultTrialMaxScene3D
}

func (s *Service) SoftwareRunDeadline() (time.Time, bool) {
	if s == nil {
		return time.Time{}, false
	}
	s.mu.RLock()
	claims := s.claims
	s.mu.RUnlock()
	if claims != nil && !claims.SoftwareRunDeadline.IsZero() {
		return claims.SoftwareRunDeadline.UTC(), true
	}
	info := s.ensureTrialInfo()
	if info == nil || strings.TrimSpace(info.SoftwareRunDeadline) == "" {
		return time.Time{}, false
	}
	deadline, err := time.Parse(time.RFC3339, info.SoftwareRunDeadline)
	if err != nil {
		return time.Time{}, false
	}
	return deadline.UTC(), true
}

// DataQueryExpired reports whether runtime data query/collection capabilities must stop.
func (s *Service) DataQueryExpired() bool {
	if s == nil {
		return false
	}
	status := s.GetStatus().Status
	if status == StatusAuthorized {
		return false
	}
	if status == StatusExpired {
		return true
	}
	deadline, ok := s.SoftwareRunDeadline()
	return ok && !time.Now().UTC().Before(deadline)
}

func (s *Service) ensureTrialInfo() *Info {
	s.mu.RLock()
	info := s.trialInfo
	s.mu.RUnlock()
	if info != nil {
		return info
	}
	s.loadTrialInfo(context.Background())
	s.mu.RLock()
	defer s.mu.RUnlock()
	return s.trialInfo
}

func (s *Service) loadTrialInfo(ctx context.Context) {
	initTime := time.Now().UTC()
	if s.initTime != nil {
		if value, err := s.initTime(ctx); err == nil {
			initTime = value
		} else {
			logging.Warnf("Failed to load runtime init time for trial license: %v", err)
		}
	}
	info := &Info{
		MaxDashboard:        DefaultTrialMaxDashboard,
		MaxScada:            DefaultTrialMaxScada,
		MaxScene3D:          DefaultTrialMaxScene3D,
		SoftwareRunDeadline: initTime.Add(DefaultTrialDuration).UTC().Format(time.RFC3339),
	}
	s.mu.Lock()
	s.trialInfo = info
	s.mu.Unlock()
}

func (s *Service) parseAndMatch(data string) (*Claims, error) {
	if s == nil || s.identity == nil {
		return nil, fmt.Errorf("license service identity provider is nil")
	}
	publicKey, err := LoadPublicKey(s.publicKeyFile)
	if err != nil {
		return nil, err
	}
	claims, err := ParseLicense(data, publicKey)
	if err != nil {
		return nil, err
	}
	runtimeID, secret, err := s.identity()
	if err != nil {
		return nil, fmt.Errorf("load runtime identity: %w", err)
	}
	if err := MatchRuntime(claims, runtimeID, secret); err != nil {
		return nil, err
	}
	return claims, nil
}
