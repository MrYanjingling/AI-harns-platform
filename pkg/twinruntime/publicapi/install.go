package publicapi

import (
	"github.com/gin-gonic/gin"

	"harns-platform/pkg/twin/dataset"
	"harns-platform/pkg/twin/generic"
	"harns-platform/pkg/twinruntime/cache"
	"harns-platform/pkg/twinruntime/controllog"
	"harns-platform/pkg/twinruntime/guard"
)

// Dependencies groups services required by `/api/runtime/v1/*` visitor endpoints.
type Dependencies struct {
	Cache         *cache.RuntimeCache
	DatasetSvc    *dataset.Service
	TokenSecret   string
	FileDir       string
	ControlLogSvc *controllog.Service
}

// Handler serves `/api/runtime/v1` visitor bootstrap, scene snapshot, dataset execution/stream, and CAS static files.
type Handler struct {
	deps   Dependencies
	signer *guard.Signer
}

func NewHandler(deps Dependencies) (*Handler, error) {
	signer, err := guard.NewSigner(deps.TokenSecret, deps.Cache)
	if err != nil {
		return nil, err
	}
	return &Handler{
		deps:   deps,
		signer: signer,
	}, nil
}

// Install registers all `/api/runtime/v1` routes on group.
func Install(group *gin.RouterGroup, deps Dependencies) error {
	h, err := NewHandler(deps)
	if err != nil {
		return err
	}

	smallBody := generic.BodyLimit(2 * 1024 * 1024)

	// Unauthenticated bootstrap & immutable content-addressed file serving.
	group.POST("/bootstrap", smallBody, h.BootstrapHandler)
	group.GET("/files/*filepath", h.ServeFileHandler)
	group.HEAD("/files/*filepath", h.ServeFileHandler)

	// Session-guarded visitor runtime endpoints.
	guarded := group.Group("", h.signer.Middleware())
	guarded.POST("/refresh", smallBody, h.RefreshHandler)
	guarded.GET("/bundle", h.GetEntryBundleHandler)
	guarded.GET("/scenes/:targetSceneId", h.GetReachableSceneHandler)
	guarded.GET("/datasets/:datasetId/meta", h.GetDatasetMetaHandler)
	guarded.GET("/datasets/:datasetId/devices", h.ListDatasetDevicesHandler)
	guarded.POST("/datasets/:datasetId/execute", smallBody, h.ExecuteDatasetHandler)
	guarded.POST("/datasets/:datasetId/control", smallBody, h.ControlDatasetHandler)
	guarded.GET("/datasets/:datasetId/stream", h.StreamDatasetHandler)
	return nil
}
