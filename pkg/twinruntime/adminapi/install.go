package adminapi

import (
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"

	"harns-platform/pkg/twin/apis/response"
	"harns-platform/pkg/twin/auth"
	"harns-platform/pkg/twin/dataset"
	"harns-platform/pkg/twin/datasource"
	"harns-platform/pkg/twin/generic"
	"harns-platform/pkg/twin/rttoken"
	"harns-platform/pkg/twin/user"
	"harns-platform/pkg/twinruntime/cache"
	"harns-platform/pkg/twinruntime/importer"
	"harns-platform/pkg/twinruntime/licensemgr"
	"harns-platform/pkg/twinruntime/store"
)

// Dependencies groups services required by `/api/v1/*` management endpoints.
type Dependencies struct {
	Store         *store.Store
	Cache         *cache.RuntimeCache
	Importer      *importer.Importer
	AuthSvc       *auth.Service
	DatasourceSvc *datasource.Service
	DatasetSvc    *dataset.Service
	RuntimeID     string
	Secret        string
	LicenseSvc    *licensemgr.Service
	MaxBodyBytes  int64
}

// Handler serves `/api/v1` scene, bundle import, publish link, and read-only data inspection endpoints.
type Handler struct {
	deps Dependencies
}

func NewHandler(deps Dependencies) *Handler {
	if deps.MaxBodyBytes <= 0 {
		deps.MaxBodyBytes = 256 * 1024 * 1024
	}
	return &Handler{deps: deps}
}

// Install registers all `/api/v1` routes on group.
func Install(group *gin.RouterGroup, deps Dependencies) {
	h := NewHandler(deps)
	jsonLimit := generic.BodyLimit(10 * 1024 * 1024)
	bundleLimit := generic.BodyLimit(h.deps.MaxBodyBytes)

	// Bundle import accepts either X-Api-Token (from Twin Studio direct push) or Admin Bearer JWT.
	group.POST("/bundles/import", bundleLimit, h.adminOrDeployAuth(), h.ImportBundleHandler)
	group.GET("/license", h.adminOrDeployAuth(), h.GetLicenseHandler)
	group.POST("/license/import", h.adminOrDeployAuth(), h.ImportLicenseHandler)
	group.GET("/deploy/check", h.adminOrDeployAuth(), func(c *gin.Context) {
		response.WriteOK(c, gin.H{"runtimeId": strings.TrimSpace(h.deps.RuntimeID), "status": "ok"})
	})

	authed := group.Group("", jsonLimit, h.deps.AuthSvc.Auth())
	authed.GET("/scenes", h.ListScenesHandler)
	authed.GET("/scenes/:id", h.GetSceneHandler)
	authed.PATCH("/scenes/:id/status", h.UpdateSceneStatusHandler)
	authed.DELETE("/scenes/:id", h.DeleteSceneHandler)

	authed.GET("/scenes/:id/links", h.ListSceneLinksHandler)
	authed.POST("/scenes/:id/links", h.CreateSceneLinkHandler)
	authed.PUT("/links/:linkId", h.UpdateLinkHandler)
	authed.PATCH("/links/:linkId/status", h.UpdateLinkStatusHandler)
	authed.POST("/links/:linkId/reset-token", h.ResetLinkTokenHandler)
	authed.DELETE("/links/:linkId", h.DeleteLinkHandler)

	// Strictly read-only Data Management endpoints (populated via .twinpkg import, GC'd with scenes).
	authed.GET("/datasources", h.ListDatasourcesHandler)
	authed.GET("/datasources/:id", h.GetDatasourceHandler)
	authed.GET("/datasets", h.ListDatasetsHandler)
	authed.GET("/datasets/:id", h.GetDatasetHandler)
}

func (h *Handler) adminOrDeployAuth() gin.HandlerFunc {
	runtimeID := strings.TrimSpace(h.deps.RuntimeID)
	secret := strings.TrimSpace(h.deps.Secret)
	return func(c *gin.Context) {
		raw := strings.TrimSpace(c.GetHeader(rttoken.HeaderName))
		if raw != "" {
			if runtimeID == "" || secret == "" {
				response.WriteError(c, response.ErrUnauthorized("运行态未配置 runtime-id 或 secret"))
				c.Abort()
				return
			}
			claims := &jwt.RegisteredClaims{}
			token, err := jwt.ParseWithClaims(raw, claims, func(token *jwt.Token) (any, error) {
				if token.Method.Alg() != jwt.SigningMethodHS256.Alg() {
					return nil, jwt.ErrSignatureInvalid
				}
				return rttoken.SigningKey(secret), nil
			},
				jwt.WithValidMethods([]string{jwt.SigningMethodHS256.Alg()}),
				jwt.WithExpirationRequired(),
				jwt.WithLeeway(30*time.Second),
				jwt.WithIssuer(rttoken.DefaultIssuer),
				jwt.WithAudience(runtimeID),
			)
			if err != nil || token == nil || !token.Valid {
				response.WriteError(c, response.ErrUnauthorized("API 令牌无效"))
				c.Abort()
				return
			}
			if claims.ExpiresAt == nil || claims.IssuedAt == nil ||
				claims.ExpiresAt.Time.Sub(claims.IssuedAt.Time) > rttoken.DefaultTTL+time.Minute {
				response.WriteError(c, response.ErrUnauthorized("API 令牌有效期无效"))
				c.Abort()
				return
			}
			op := strings.TrimSpace(c.GetHeader("X-Deploy-Operator"))
			if op == "" || len(op) > 64 {
				op = "studio-deploy"
			}
			c.Set(user.OperatorKey, op)
			c.Next()
			return
		}
		h.deps.AuthSvc.Auth()(c)
	}
}

func operatorFromContext(c *gin.Context) string {
	if v, ok := c.Get(user.OperatorKey); ok {
		if s, ok := v.(string); ok && strings.TrimSpace(s) != "" {
			return strings.TrimSpace(s)
		}
	}
	return "admin"
}
