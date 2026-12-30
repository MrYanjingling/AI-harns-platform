package web

import (
	"context"
	"database/sql"
	"fmt"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/redis/go-redis/v9"

	"harns-platform/pkg/host"
	"harns-platform/pkg/twin/apis/response"
	"harns-platform/pkg/twin/auth"
	"harns-platform/pkg/twin/dataset"
	"harns-platform/pkg/twin/datasource"
	"harns-platform/pkg/twin/generic"
	"harns-platform/pkg/twin/httpx"
	"harns-platform/pkg/twin/i18n"
	"harns-platform/pkg/twin/logging"
	"harns-platform/pkg/twin/user"
	"harns-platform/pkg/twinruntime/adminapi"
	"harns-platform/pkg/twinruntime/cache"
	"harns-platform/pkg/twinruntime/controllog"
	"harns-platform/pkg/twinruntime/importer"
	"harns-platform/pkg/twinruntime/licensemgr"
	"harns-platform/pkg/twinruntime/migrate"
	"harns-platform/pkg/twinruntime/publicapi"
	"harns-platform/pkg/twinruntime/store"
	"harns-platform/pkg/version"
)

// Dependencies holds the runtime infrastructure wired into harns-twin-runtime.
type Dependencies struct {
	Port                    string
	PublicURL               string
	MaxBodyBytes            int64
	CORS                    generic.CORSConfig
	Security                auth.Config
	TrustedProxies          []string
	UIDir                   string
	DataDir                 string
	LicensePublicKeyFile    string
	FileDir                 string
	ControlLogRetentionDays int
	StorageDriver           string
	DB                      *sql.DB
	Redis                   redis.UniversalClient
	// RouteInstallers allows modular admin/public sub-packages to mount routes cleanly.
	ExtraInstallers []func(s *Server) error
}

// Server wraps the generic HTTP server and Harns Twin Runtime routes.
type Server struct {
	*generic.Server
	deps                    Dependencies
	rtStore                 *store.Store
	rtCache                 *cache.RuntimeCache
	importer                *importer.Importer
	authSvc                 *auth.Service
	userSvc                 *user.Service
	dsSvc                   *datasource.Service
	dsetSvc                 *dataset.Service
	kafkaSchemaSync         *dataset.KafkaDatasetSyncManager
	dsMonitor               *datasource.HealthMonitor
	runtimeMeta             *store.RuntimeMeta
	licenseSvc              *licensemgr.Service
	controlLogSvc           *controllog.Service
	controlLogRetentionDays int
	bgCancel                context.CancelFunc
	bgWG                    sync.WaitGroup
}

func NewServer(router *gin.Engine, deps Dependencies) (*Server, error) {
	if len(deps.TrustedProxies) > 0 {
		_ = router.SetTrustedProxies(deps.TrustedProxies)
	} else {
		_ = router.SetTrustedProxies([]string{"127.0.0.1", "::1"})
	}

	router.Use(generic.CORS(deps.CORS))
	router.Use(i18n.Middleware())
	router.Use(httpx.Recovery())
	router.HandleMethodNotAllowed = true

	if deps.MaxBodyBytes <= 0 {
		deps.MaxBodyBytes = 256 * 1024 * 1024
	}
	if deps.ControlLogRetentionDays <= 0 {
		deps.ControlLogRetentionDays = 30
	}

	s := &Server{
		Server:                  &generic.Server{Router: router, Port: deps.Port},
		deps:                    deps,
		controlLogRetentionDays: deps.ControlLogRetentionDays,
	}

	router.GET("/healthz", s.healthHandler)
	router.GET("/readyz", s.readinessHandler)
	router.NoRoute(s.handleNoRoute)
	router.NoMethod(func(c *gin.Context) {
		response.WriteError(c, response.ErrMethodNotAllowed())
	})

	if err := s.installCoreHandlers(); err != nil {
		return nil, err
	}
	return s, nil
}

func (s *Server) RuntimeStore() *store.Store             { return s.rtStore }
func (s *Server) RuntimeCache() *cache.RuntimeCache      { return s.rtCache }
func (s *Server) AuthService() *auth.Service             { return s.authSvc }
func (s *Server) DatasourceService() *datasource.Service { return s.dsSvc }
func (s *Server) DatasetService() *dataset.Service       { return s.dsetSvc }
func (s *Server) Dependencies() Dependencies             { return s.deps }
func (s *Server) RuntimeMeta() *store.RuntimeMeta        { return s.runtimeMeta }

// StartBackground starts visit counter flushing, datasource health checks, and control log rotation.
func (s *Server) StartBackground(ctx context.Context) {
	bgCtx, cancel := context.WithCancel(ctx)
	s.bgCancel = cancel
	s.bgWG.Add(1)
	go s.runControlLogRetention(bgCtx)
	if s.rtCache != nil {
		s.rtCache.Visits().Start(bgCtx)
	}
	if s.dsMonitor != nil {
		s.dsMonitor.Start(bgCtx)
	}
	if s.kafkaSchemaSync != nil {
		s.kafkaSchemaSync.Start(bgCtx)
	}
}

func (s *Server) runControlLogRetention(ctx context.Context) {
	defer s.bgWG.Done()
	if s.controlLogSvc == nil {
		return
	}
	days := s.controlLogRetentionDays
	if days <= 0 {
		days = 30
	}
	cleanup := func() {
		cutoff := time.Now().UTC().AddDate(0, 0, -days)
		n, err := s.controlLogSvc.DeleteBefore(ctx, cutoff)
		if err != nil {
			logging.WarnS("rotate runtime control logs failed", "err", err)
			return
		}
		if n > 0 {
			logging.InfoS("rotated runtime control logs", "deleted", n, "retentionDays", days)
		}
	}
	cleanup()
	ticker := time.NewTicker(time.Hour)
	defer ticker.Stop()
	for {
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
			cleanup()
		}
	}
}

// StopBackground flushes visit stats, stops health monitors, stops rotation, and closes all datasource pools.
func (s *Server) StopBackground() {
	if s.bgCancel != nil {
		s.bgCancel()
	}
	if s.kafkaSchemaSync != nil {
		s.kafkaSchemaSync.Stop()
	}
	if s.dsMonitor != nil {
		s.dsMonitor.Stop()
	}
	if s.rtCache != nil {
		s.rtCache.Visits().Stop()
	}
	s.bgWG.Wait()
	datasource.CloseAllPools()
}

func (s *Server) installCoreHandlers() error {
	adminV1 := s.Router.Group("/api/v1")
	adminV1.GET("/health", s.healthHandler)
	adminV1.HEAD("/health", s.healthHandler)
	adminV1.GET("/ready", s.readinessHandler)
	adminV1.HEAD("/ready", s.readinessHandler)

	if s.deps.DB == nil {
		return nil
	}

	driver := migrate.NormalizeDialect(s.deps.StorageDriver)
	s.rtStore = store.New(s.deps.DB, driver)
	s.controlLogSvc = controllog.NewService(s.rtStore)
	runtimeMeta, err := s.rtStore.LoadOrCreateRuntimeMeta(context.Background())
	if err != nil {
		return fmt.Errorf("init runtime meta: %w", err)
	}
	s.runtimeMeta = runtimeMeta
	licenseSvc := licensemgr.NewService(licensemgr.NewStore(s.deps.DB), func() (string, string, error) {
		return s.runtimeMeta.ID, s.runtimeMeta.Secret, nil
	}, s.deps.LicensePublicKeyFile)
	licenseSvc.SetInitTimeProvider(func(context.Context) (time.Time, error) {
		return s.runtimeMeta.InitTime, nil
	})
	if loadErr := licenseSvc.Load(context.Background()); loadErr != nil {
		logging.WarnS("load runtime license failed", "err", loadErr)
	}
	s.licenseSvc = licenseSvc
	s.rtCache = cache.New(s.rtStore)
	if err := s.rtCache.Reload(context.Background()); err != nil {
		return fmt.Errorf("init runtime cache: %w", err)
	}
	s.importer = importer.New(s.rtStore, s.rtCache, s.deps.FileDir)
	s.importer.SetSceneQuotaChecker(func(counts map[string]int) error {
		if s.licenseSvc == nil {
			return nil
		}
		maxDashboard, maxScada, maxScene3D := s.licenseSvc.Limits()
		if counts["dashboard"] > maxDashboard || counts["scada"] > maxScada || counts["scene3d"] > maxScene3D {
			return response.ErrBadRequestI18n("license.scene_quota_exceeded", maxDashboard, maxScada, maxScene3D)
		}
		return nil
	})

	s.userSvc = user.NewService(user.NewSQLStore(s.deps.DB))

	var sessStore auth.SessionStore
	if s.deps.Redis != nil {
		sessStore = auth.NewRedisSessionStore(s.deps.Redis)
	} else {
		sessStore = auth.NewSQLSessionStore(s.deps.DB)
	}
	authSvc, err := auth.NewServiceWithSessionStore(s.userSvc, sessStore, s.deps.Security)
	if err != nil {
		return fmt.Errorf("init runtime auth service: %w", err)
	}
	s.authSvc = authSvc
	s.userSvc.SetSessionInvalidator(authSvc)

	dsStore := datasource.NewSQLStore(s.deps.DB)
	s.dsSvc = datasource.NewService(dsStore)
	s.dsMonitor = datasource.NewHealthMonitor(dsStore, 60*time.Second)

	var dsetStore dataset.Store
	if driver == migrate.DialectSQLite {
		dsetStore = dataset.NewSQLiteStore(s.deps.DB)
	} else {
		dsetStore = dataset.NewMySQLStore(s.deps.DB)
	}
	s.dsetSvc = dataset.NewService(dsetStore, s.dsSvc)
	s.kafkaSchemaSync = dataset.NewKafkaDatasetSyncManager(s.dsetSvc, dataset.KafkaSyncOptions{UpdateSnapshot: true})
	s.dsetSvc.SetKafkaDatasetSyncManager(s.kafkaSchemaSync)
	s.dsetSvc.SetSceneReferenceProvider(runtimeDatasetSceneRefProvider{db: s.deps.DB})
	s.dsSvc.SetDatasetSyncer(s.dsetSvc.SyncDatasourceDatasets)
	s.dsetSvc.SetDataQueryGuard(func() error {
		if licenseSvc != nil && licenseSvc.DataQueryExpired() {
			return response.ErrForbiddenI18n("error.license_expired")
		}
		return nil
	})

	// System info & Admin Auth/User endpoints.
	adminBodyLimit := generic.BodyLimit(10 * 1024 * 1024)
	adminV1.GET("/system/info", s.authSvc.Auth(), func(c *gin.Context) {
		hostInfo := host.GetSystemInfo(c.Request.Context())
		payload := gin.H{
			"service":        "harns-twin-runtime",
			"publicUrl":      s.deps.PublicURL,
			"storageDriver":  driver,
			"version":        version.Version(),
			"releaseVersion": version.Version(),
			"commitId":       version.CommitID(),
			"hardwareId":     hostInfo.HardwareID,
			"architecture":   hostInfo.Architecture,
			"cpuModel":       hostInfo.CPUModel,
			"osVersion":      hostInfo.OSVersion,
			"kernelVersion":  hostInfo.KernelVersion,
		}
		if s.runtimeMeta != nil {
			payload["runtimeId"] = s.runtimeMeta.ID
		}
		response.WriteOK(c, payload)
	})
	adminV1.GET("/runtimeMeta", s.authSvc.Auth(), s.runtimeMetaHandler)
	adminV1.GET("/runtimeCpu", s.authSvc.Auth(), s.runtimeCPUHandler)
	adminV1.GET("/runtimeMem", s.authSvc.Auth(), s.runtimeMemHandler)
	adminV1.GET("/runtimeDisk", s.authSvc.Auth(), s.runtimeDiskHandler)

	authGroup := adminV1.Group("/auth", adminBodyLimit)
	authGroup.POST("/login", s.authSvc.LoginHandler)
	authGroup.POST("/logout", s.authSvc.LogoutHandler)
	authGroup.GET("/me", s.authSvc.Auth(), s.authSvc.CurrentUserHandler)

	userGroup := adminV1.Group("/users", adminBodyLimit, s.authSvc.Auth())
	userGroup.GET("", s.userSvc.ListHandler)
	userGroup.GET("/:id", s.userSvc.GetHandler)
	userGroup.POST("", s.userSvc.CreateHandler)
	userGroup.PUT("/:id", s.userSvc.UpdateHandler)
	userGroup.PATCH("/:id/status", s.userSvc.UpdateStatusHandler)
	userGroup.PUT("/:id/password", s.userSvc.ResetPasswordHandler)
	userGroup.DELETE("/:id", s.userSvc.DeleteHandler)

	// Install runtime management endpoints (/api/v1/*).
	adminapi.Install(adminV1, adminapi.Dependencies{
		Store:         s.rtStore,
		Cache:         s.rtCache,
		Importer:      s.importer,
		AuthSvc:       s.authSvc,
		RuntimeID:     s.runtimeMeta.ID,
		Secret:        s.runtimeMeta.Secret,
		LicenseSvc:    s.licenseSvc,
		ControlLogSvc: s.controlLogSvc,
		MaxBodyBytes:  s.deps.MaxBodyBytes,
	})

	// Data management: use the same handlers as Studio for full CRUD parity.
	dsAdminGroup := adminV1.Group("/datasources", adminBodyLimit, s.authSvc.Auth())
	datasource.InstallHandler(dsAdminGroup, s.dsSvc)

	dsetAdminGroup := adminV1.Group("/datasets", adminBodyLimit, s.authSvc.Auth())
	dataset.InstallHandler(dsetAdminGroup, s.dsetSvc)
	dsetAdminGroup.GET("/:id/stream", s.dsetSvc.StreamHandler)

	// Install visitor screen gateway endpoints (/api/runtime/v1/*).
	publicV1 := s.Router.Group("/api/runtime/v1")
	if err := publicapi.Install(publicV1, publicapi.Dependencies{
		Cache:         s.rtCache,
		DatasetSvc:    s.dsetSvc,
		TokenSecret:   s.deps.Security.TokenSecret,
		FileDir:       s.deps.FileDir,
		ControlLogSvc: s.controlLogSvc,
	}); err != nil {
		return fmt.Errorf("install runtime public api: %w", err)
	}

	for _, installer := range s.deps.ExtraInstallers {
		if err := installer(s); err != nil {
			return err
		}
	}
	return nil
}

func (s *Server) healthHandler(c *gin.Context) {
	payload := gin.H{"service": "harns-twin-runtime", "status": "ok"}
	if s.runtimeMeta != nil {
		payload["runtimeId"] = s.runtimeMeta.ID
	}
	response.WriteOK(c, payload)
}

func (s *Server) readinessHandler(c *gin.Context) {
	ctx, cancel := context.WithTimeout(c.Request.Context(), 3*time.Second)
	defer cancel()

	driver := migrate.NormalizeDialect(s.deps.StorageDriver)
	status := gin.H{
		"storage": driver,
		"db":      "disabled",
		"redis":   "disabled",
	}
	ready := true

	if s.deps.DB != nil {
		if err := s.deps.DB.PingContext(ctx); err != nil {
			status["db"] = "error: " + err.Error()
			ready = false
		} else {
			status["db"] = "ok"
		}
	}
	if s.deps.Redis != nil {
		if err := s.deps.Redis.Ping(ctx).Err(); err != nil {
			status["redis"] = "error: " + err.Error()
			ready = false
		} else {
			status["redis"] = "ok"
		}
	}
	if !ready {
		c.JSON(http.StatusServiceUnavailable, response.Result{
			Code:    http.StatusServiceUnavailable,
			Message: "service not ready",
			Data:    status,
		})
		return
	}
	response.WriteOK(c, status)
}

func (s *Server) handleNoRoute(c *gin.Context) {
	if s.serveUI(c) {
		return
	}
	response.WriteError(c, response.ErrNotFound("接口不存在"))
}

// serveUI hosts `ui/twin/apps/runtime/dist` without setting X-Frame-Options so
// `/runtime/:publishCode` can be natively embedded inside external iframes.
func (s *Server) serveUI(c *gin.Context) bool {
	if strings.TrimSpace(s.deps.UIDir) == "" {
		return false
	}
	if c.Request.Method != http.MethodGet && c.Request.Method != http.MethodHead {
		return false
	}
	requestPath := c.Request.URL.Path
	if requestPath == "/api" || strings.HasPrefix(requestPath, "/api/") {
		return false
	}

	dir, err := filepath.Abs(s.deps.UIDir)
	if err != nil {
		return false
	}
	indexPath := filepath.Join(dir, "index.html")
	if info, err := os.Stat(indexPath); err != nil || info.IsDir() {
		return false
	}

	clean := strings.TrimPrefix(filepath.Clean(requestPath), string(filepath.Separator))
	if clean == "" || clean == "." {
		c.Header("Cache-Control", "no-cache")
		c.File(indexPath)
		return true
	}

	target := filepath.Join(dir, filepath.FromSlash(clean))
	rel, err := filepath.Rel(dir, target)
	if err != nil || rel == ".." || strings.HasPrefix(rel, ".."+string(filepath.Separator)) {
		return false
	}
	if info, err := os.Stat(target); err == nil && !info.IsDir() {
		if strings.HasPrefix(clean, "assets/") {
			c.Header("Cache-Control", "public, max-age=31536000, immutable")
		}
		c.File(target)
		return true
	}
	if strings.HasPrefix(clean, "assets/") {
		return false
	}

	c.Header("Cache-Control", "no-cache")
	c.File(indexPath)
	return true
}
