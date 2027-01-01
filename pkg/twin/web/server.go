package web

import (
	"context"
	"database/sql"
	"fmt"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/minio/minio-go/v7"
	"github.com/redis/go-redis/v9"

	"harns-platform/pkg/twin/aiassistant"
	"harns-platform/pkg/twin/aimgr"
	"harns-platform/pkg/twin/apis/response"
	"harns-platform/pkg/twin/auth"
	"harns-platform/pkg/twin/bundle"
	"harns-platform/pkg/twin/dataset"
	"harns-platform/pkg/twin/datasource"
	"harns-platform/pkg/twin/file"
	"harns-platform/pkg/twin/generic"
	"harns-platform/pkg/twin/httpx"
	"harns-platform/pkg/twin/i18n"
	"harns-platform/pkg/twin/mock"
	"harns-platform/pkg/twin/publish"
	"harns-platform/pkg/twin/publishnode"
	"harns-platform/pkg/twin/resource"
	"harns-platform/pkg/twin/resourcefile"
	"harns-platform/pkg/twin/scene"
	"harns-platform/pkg/twin/user"
)

// Dependencies holds the runtime infrastructure clients wired into the HTTP server.
type Dependencies struct {
	Port         string
	MaxBodyBytes int64
	CORS         generic.CORSConfig
	Security     auth.Config
	UIDir        string
	FileDir      string
	DB           *sql.DB
	Redis        redis.UniversalClient
	MinIO        *minio.Client
	MinIOBucket  string
}

// Server wraps the generic HTTP server and Twin backend routes.
type Server struct {
	*generic.Server
	deps                 Dependencies
	dsMonitor            *datasource.HealthMonitor
	datasetSyncScheduler *datasource.DatasetSyncScheduler
	kafkaSchemaSync      *dataset.KafkaDatasetSyncManager
	publishSvc           *publish.Service
	publishNodeMonitor   *publishnode.HealthMonitor
}

// StartBackground launches background workers such as datasource health polling.
func (s *Server) StartBackground(ctx context.Context) {
	if s.dsMonitor != nil {
		s.dsMonitor.Start(ctx)
	}
	if s.datasetSyncScheduler != nil {
		s.datasetSyncScheduler.Start(ctx)
	}
	if s.kafkaSchemaSync != nil {
		s.kafkaSchemaSync.Start(ctx)
	}
	if s.publishSvc != nil {
		s.publishSvc.StartWorker(ctx)
	}
	if s.publishNodeMonitor != nil {
		s.publishNodeMonitor.Start(ctx)
	}
}

// StopBackground gracefully stops all background workers and closes pooled datasource connections.
func (s *Server) StopBackground() {
	if s.publishNodeMonitor != nil {
		s.publishNodeMonitor.Stop()
	}
	if s.publishSvc != nil {
		s.publishSvc.StopWorker()
	}
	if s.kafkaSchemaSync != nil {
		s.kafkaSchemaSync.Stop()
	}
	if s.datasetSyncScheduler != nil {
		s.datasetSyncScheduler.Stop()
	}
	if s.dsMonitor != nil {
		s.dsMonitor.Stop()
	}
	datasource.CloseAllPools()
}

func NewServer(router *gin.Engine, deps Dependencies) (*Server, error) {
	router.Use(generic.CORS(deps.CORS))
	router.Use(i18n.Middleware())
	router.Use(httpx.Recovery())
	router.HandleMethodNotAllowed = true

	s := &Server{
		Server: &generic.Server{Router: router, Port: deps.Port},
		deps:   deps,
	}
	router.NoRoute(s.handleNoRoute)
	router.NoMethod(func(c *gin.Context) {
		response.WriteError(c, response.ErrMethodNotAllowed())
	})

	if err := s.installHandlers(); err != nil {
		return nil, err
	}
	return s, nil
}

// handleNoRoute serves frontend static assets before falling back to an API-style 404.
func (s *Server) handleNoRoute(c *gin.Context) {
	if s.serveUI(c) {
		return
	}
	response.WriteError(c, response.ErrNotFound("接口不存在"))
}

// serveUI serves the configured frontend directory and falls back to index.html
// for client-side routes. It never handles /api requests.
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

func (s *Server) installHandlers() error {
	v1 := s.Router.Group("/api/v1")
	v1.Use(generic.BodyLimit(s.deps.MaxBodyBytes))

	healthFn := func(c *gin.Context) {
		response.WriteOK(c, gin.H{"service": "harns-twin-studio", "status": "ok"})
	}
	v1.GET("/health", healthFn)
	v1.HEAD("/health", healthFn)
	v1.GET("/ready", s.readinessHandler)
	v1.HEAD("/ready", s.readinessHandler)
	mock.InstallHandler(v1)

	if s.deps.DB == nil {
		return nil
	}

	userSvc := user.NewService(user.NewMySQLStore(s.deps.DB))
	authSvc, err := auth.NewService(userSvc, s.deps.Redis, s.deps.Security)
	if err != nil {
		return fmt.Errorf("init auth service: %w", err)
	}
	userSvc.SetSessionInvalidator(authSvc)

	publishNodeSvc := publishnode.NewService(publishnode.NewSQLStore(s.deps.DB))
	s.publishNodeMonitor = publishnode.NewHealthMonitor(publishNodeSvc, 60*time.Second)
	publishNodeGroup := v1.Group("/publishNodes", authSvc.Auth())
	publishnode.InstallHandler(publishNodeGroup, publishNodeSvc)

	authGroup := v1.Group("/auth")
	authGroup.POST("/login", authSvc.LoginHandler)
	authGroup.POST("/logout", authSvc.LogoutHandler)
	authGroup.GET("/me", authSvc.Auth(), authSvc.CurrentUserHandler)
	authGroup.GET("/index", authSvc.Auth(), authSvc.CurrentUserHandler)

	userGroup := v1.Group("/users", authSvc.Auth())
	userGroup.GET("", userSvc.ListHandler)
	userGroup.GET("/:id", userSvc.GetHandler)
	userGroup.POST("", userSvc.CreateHandler)
	userGroup.PUT("/:id", userSvc.UpdateHandler)
	userGroup.PATCH("/:id/status", userSvc.UpdateStatusHandler)
	userGroup.PUT("/:id/password", userSvc.ResetPasswordHandler)
	userGroup.DELETE("/:id", userSvc.DeleteHandler)

	objStore := s.buildObjectStore()
	if objStore != nil {
		fileHandler := file.NewHandler(objStore)
		fileGroup := v1.Group("/files")
		fileGroup.POST("/upload", authSvc.Auth(), fileHandler.UploadHandler)
		fileGroup.POST("/batch-upload", authSvc.Auth(), fileHandler.BatchUploadHandler)
		fileGroup.GET("/*filepath", fileHandler.DownloadHandler)
		fileGroup.DELETE("/*filepath", authSvc.Auth(), fileHandler.DeleteHandler)
	}

	resSvc := resource.NewService(resource.NewMySQLStore(s.deps.DB), objStore)

	fileLibSvc := resourcefile.NewService(resourcefile.NewMySQLStore(s.deps.DB), objStore)
	fileLibGroup := v1.Group("/file-library", authSvc.Auth())
	fileLibGroup.GET("", fileLibSvc.ListHandler)
	fileLibGroup.GET("/:id", fileLibSvc.GetHandler)
	fileLibGroup.POST("", fileLibSvc.CreateHandler)
	fileLibGroup.PUT("/:id", fileLibSvc.UpdateHandler)
	fileLibGroup.DELETE("/:id", fileLibSvc.DeleteHandler)
	fileLibGroup.POST("/batch-delete", fileLibSvc.BatchDeleteHandler)

	catGroup := v1.Group("/categories", authSvc.Auth())
	catGroup.GET("", resSvc.ListCategoriesHandler)
	catGroup.GET("/:id", resSvc.GetCategoryHandler)
	catGroup.POST("", resSvc.CreateCategoryHandler)
	catGroup.PUT("/:id", resSvc.UpdateCategoryHandler)
	catGroup.DELETE("/:id", resSvc.DeleteCategoryHandler)

	resGroup := v1.Group("/resources", authSvc.Auth())
	resGroup.GET("", resSvc.ListAssetsHandler)
	resGroup.GET("/:id", resSvc.GetAssetHandler)
	resGroup.POST("", resSvc.CreateAssetHandler)
	resGroup.PUT("/:id", resSvc.UpdateAssetHandler)
	resGroup.PUT("/:id/save", resSvc.SaveAssetHandler)
	resGroup.POST("/:id/duplicate", resSvc.DuplicateAssetHandler)
	resGroup.DELETE("/:id", resSvc.DeleteAssetHandler)

	sceneSvc := scene.NewService(scene.NewMySQLStore(s.deps.DB))
	sceneGroup := v1.Group("/scenes", authSvc.Auth())
	sceneGroup.GET("", sceneSvc.ListHandler)
	sceneGroup.GET("/:id", sceneSvc.GetHandler)
	sceneGroup.POST("", sceneSvc.CreateHandler)
	sceneGroup.POST("/batch-delete", sceneSvc.BatchDeleteHandler)
	sceneGroup.PUT("/:id", sceneSvc.UpdateHandler)
	sceneGroup.DELETE("/:id", sceneSvc.DeleteHandler)
	sceneGroup.POST("/:id/duplicate", sceneSvc.DuplicateHandler)

	dsStore := datasource.NewMySQLStore(s.deps.DB)
	dsSvc := datasource.NewService(dsStore)
	s.dsMonitor = datasource.NewHealthMonitor(dsStore, 60*time.Second)

	dsGroup := v1.Group("/datasources", authSvc.Auth())
	datasource.InstallHandler(dsGroup, dsSvc)

	dsetSvc := dataset.NewService(dataset.NewMySQLStore(s.deps.DB), dsSvc)
	s.kafkaSchemaSync = dataset.NewKafkaDatasetSyncManager(dsetSvc, dataset.KafkaSyncOptions{SyncSchema: true})
	dsetSvc.SetKafkaDatasetSyncManager(s.kafkaSchemaSync)
	sceneSvc.SetDatasetValidator(dsetSvc)
	dsetSvc.SetSceneReferenceProvider(sceneSvc)
	dsSvc.SetDatasetSyncer(dsetSvc.SyncDatasourceDatasets)
	s.datasetSyncScheduler = datasource.NewDatasetSyncScheduler(dsSvc, 60*time.Minute)

	dsetGroup := v1.Group("/datasets", authSvc.Auth())
	dataset.InstallHandler(dsetGroup, dsetSvc)
	dsetGroup.GET("/:id/stream", dsetSvc.StreamHandler)

	scanner := bundle.NewScanner(sceneSvc, resSvc, dsetSvc, dsSvc, objStore)
	publishSvc := publish.NewService(scanner)
	publishSvc.SetPublishMarker(sceneSvc.MarkPublished)
	publishSvc.SetPublishedNodesRecorder(func(ctx context.Context, sceneID, operator string, nodes []publish.PublishedNode) error {
		sceneNodes := make([]scene.ScenePublishNode, 0, len(nodes))
		for _, n := range nodes {
			sceneNodes = append(sceneNodes, scene.ScenePublishNode{NodeID: n.NodeID, NodeName: n.NodeName})
		}
		return sceneSvc.RecordPublishedNodes(ctx, sceneID, sceneNodes, operator)
	})
	publishSvc.SetPublishNodeService(publishNodeSvc)
	publishSvc.SetTaskDB(s.deps.DB)
	publishSvc.SetSceneNameResolver(sceneSvc.GetName)
	publishSvc.SetSceneVersionResolver(sceneSvc.GetVersion)
	publishSvc.SetVersionRecorder(sceneSvc.UpdateReleaseVersion)
	publish.InstallHandler(sceneGroup, publishSvc)
	taskGroup := v1.Group("/tasks", authSvc.Auth())
	publish.InstallTaskHandler(taskGroup, publishSvc)
	s.publishSvc = publishSvc

	aiStore, err := aimgr.NewStore(s.deps.DB, s.deps.Security.TokenSecret)
	if err != nil {
		return fmt.Errorf("init ai store: %w", err)
	}
	aiSettings := aimgr.NewService(aiStore)
	aiGroup := v1.Group("/ai", authSvc.Auth())
	aimgr.InstallHandler(aiGroup, aiSettings)
	aiassistant.NewService(aiSettings, objStore).InstallHandler(aiGroup)

	return nil
}

func (s *Server) buildObjectStore() file.ObjectStore {
	if s.deps.MinIO != nil && strings.TrimSpace(s.deps.MinIOBucket) != "" {
		return file.NewMinIOStore(s.deps.MinIO, s.deps.MinIOBucket)
	}
	if strings.TrimSpace(s.deps.FileDir) != "" {
		return file.NewLocalStore(s.deps.FileDir)
	}
	return nil
}

func (s *Server) readinessHandler(c *gin.Context) {
	ctx, cancel := context.WithTimeout(c.Request.Context(), 3*time.Second)
	defer cancel()

	status := gin.H{
		"mysql": "disabled",
		"redis": "disabled",
		"minio": "disabled",
	}
	ready := true

	if s.deps.DB != nil {
		if err := s.deps.DB.PingContext(ctx); err != nil {
			status["mysql"] = "error: " + err.Error()
			ready = false
		} else {
			status["mysql"] = "ok"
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
	if s.deps.MinIO != nil {
		if s.deps.MinIOBucket != "" {
			if _, err := s.deps.MinIO.BucketExists(ctx, s.deps.MinIOBucket); err != nil {
				status["minio"] = "error: " + err.Error()
				ready = false
			} else {
				status["minio"] = "ok"
			}
		} else {
			status["minio"] = "ok"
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
