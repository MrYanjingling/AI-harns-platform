package web

import (
	"context"
	"crypto/tls"
	"fmt"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"time"

	"harns-platform/cmd/gateway/config"
	"harns-platform/cmd/gateway/options"
	"harns-platform/pkg/apis/response"
	"harns-platform/pkg/gateway/ai/assistant"
	"harns-platform/pkg/gateway/aimgr"
	"harns-platform/pkg/gateway/apitoken"
	"harns-platform/pkg/gateway/collectionmgr"
	"harns-platform/pkg/gateway/drivermgr"
	"harns-platform/pkg/gateway/gatewaymgr"
	"harns-platform/pkg/gateway/licensemgr"
	"harns-platform/pkg/gateway/logmgr"
	"harns-platform/pkg/gateway/pushmgr"
	"harns-platform/pkg/gateway/screenmgr"
	"harns-platform/pkg/gateway/simulatormgr"
	"harns-platform/pkg/gateway/updatemgr"
	"harns-platform/pkg/gateway/usermgr"
	"harns-platform/pkg/generic"
	"harns-platform/pkg/logging"
	"harns-platform/pkg/version"

	"github.com/gin-gonic/gin"
)

type Server struct {
	*generic.Server
	*config.Config
}

func NewServer(router *gin.Engine, o *options.Options, config *config.Config) (*Server, error) {
	router.Use(generic.CORS(config.CORS))
	router.Use(gin.Recovery())
	router.HandleMethodNotAllowed = true
	router.NoMethod(func(c *gin.Context) {
		response.WriteError(c, http.StatusBadRequest, response.ErrMethodNotAllowed())
	})

	s := &generic.Server{
		Router: router,
		Port:   o.Port,
	}

	server := &Server{
		Server: s,
		Config: config,
	}
	router.NoRoute(server.handleNoRoute)
	if config.UIDir != "" {
		if _, err := os.Stat(filepath.Join(config.UIDir, "index.html")); err != nil {
			logging.Warnf("Gateway UI assets not found at %q: %v", config.UIDir, err)
		}
	}

	server.InstallHandlers()

	return server, nil

}

func (s *Server) handleNoRoute(c *gin.Context) {
	if s.serveUI(c) {
		return
	}
	if strings.HasPrefix(c.Request.URL.Path, "/api") {
		response.WriteError(c, http.StatusBadRequest, response.ErrNotFound())
		return
	}
	response.WriteError(c, http.StatusNotFound, response.ErrNotFound())
}

func (s *Server) serveUI(c *gin.Context) bool {
	if s == nil || strings.TrimSpace(s.Config.UIDir) == "" {
		return false
	}
	if c.Request.Method != http.MethodGet && c.Request.Method != http.MethodHead {
		return false
	}
	path := c.Request.URL.Path
	if strings.HasPrefix(path, "/api/") || path == "/api" {
		return false
	}

	dir, err := filepath.Abs(s.Config.UIDir)
	if err != nil {
		return false
	}
	indexPath := filepath.Join(dir, "index.html")
	if info, err := os.Stat(indexPath); err != nil || info.IsDir() {
		return false
	}

	clean := strings.TrimPrefix(filepath.Clean(path), string(filepath.Separator))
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

func (s *Server) InstallHandlers() {
	v1 := s.Router.Group("/api/v1")
	v1.GET("/health", func(c *gin.Context) {
		payload := gin.H{
			"status":   "ok",
			"version":  version.Version(),
			"commitId": version.CommitID(),
		}
		if s.Config.GatewayMgr != nil {
			if meta, err := s.Config.GatewayMgr.GetGatewayMeta(); err == nil && meta != nil {
				payload["gatewayId"] = meta.ID
			}
		}
		response.WriteOK(c, payload)
	})
	// Readiness probe: 200 means the gateway process is alive and serving.
	v1.GET("/ready", func(c *gin.Context) {
		response.WriteOK(c, gin.H{"status": "ready"})
	})
	v1.Use(generic.BodyLimit(s.Config.MaxBodyBytes))
	usermgr.InstallPublicHandler(v1, s.Config.UserMgr)
	screenmgr.InstallPublicHandler(v1, s.Config.ScreenMgr)

	authed := v1.Group("")
	if s.Config.APIToken != nil {
		authed.Use(s.Config.APIToken.RequireOrSession(s.Config.UserMgr.RequireAuth()))
		authed.Use(func(c *gin.Context) {
			if claims := apitoken.FromContext(c); claims != nil {
				usermgr.SetSession(c, usermgr.APISession(claims.Subject))
			}
			c.Next()
		})
	} else {
		authed.Use(s.Config.UserMgr.RequireAuth())
	}
	gatewaymgr.InstallHandler(authed, s.Config.GatewayMgr)
	drivermgr.InstallHandler(authed, s.Config.DriverMgr)
	collectionmgr.InstallHandler(authed, s.Config.CollectionMgr)
	pushmgr.InstallHandler(authed, s.Config.PushMgr)
	if s.Config.SimulatorMgr != nil {
		simulatormgr.InstallHandler(authed, s.Config.SimulatorMgr)
	}
	logmgr.InstallHandler(authed, s.Config.LogFilePath)
	if s.Config.LicenseMgr != nil {
		licensemgr.InstallHandler(authed, s.Config.LicenseMgr, s.Config.UserMgr.RequireAdmin())
	}
	usermgr.InstallHandler(authed, s.Config.UserMgr)
	updatemgr.InstallHandler(authed, s.Config.UpdateMgr, s.Config.UserMgr.RequireAdmin())
	if s.Config.AIMgr != nil {
		aimgr.InstallHandler(authed, s.Config.AIMgr)
	}
	if s.Config.ScreenMgr != nil {
		screenmgr.InstallHandler(authed, s.Config.ScreenMgr, s.Config.UserMgr.RequireAdmin())
	}
	if s.Config.Assistant != nil {
		assistant.InstallHandler(authed, s.Config.Assistant, s.Config.UserMgr.RequireAdmin())
	}
}

func (s *Server) Serve() (func(ctx context.Context), error) {
	var srv *http.Server
	if len(s.Config.CertFile) != 0 && len(s.Config.KeyFile) != 0 {
		x509KeyPair, err := tls.LoadX509KeyPair(s.Config.CertFile, s.Config.KeyFile)
		if err != nil {
			return nil, err
		}
		c := &tls.Config{
			Certificates: []tls.Certificate{x509KeyPair},
		}

		srv = &http.Server{
			Addr:              fmt.Sprintf(":%s", s.Port),
			Handler:           s.Router,
			TLSConfig:         c,
			ReadHeaderTimeout: 10 * time.Second,
			ReadTimeout:       30 * time.Second,
			WriteTimeout:      60 * time.Second,
			IdleTimeout:       120 * time.Second,
			MaxHeaderBytes:    1 << 20,
		}
		go func() {
			logging.Error(srv.ListenAndServeTLS("", ""))
		}()
	} else {
		srv = &http.Server{
			Addr:              fmt.Sprintf(":%s", s.Port),
			Handler:           s.Router,
			ReadHeaderTimeout: 10 * time.Second,
			ReadTimeout:       30 * time.Second,
			WriteTimeout:      60 * time.Second,
			IdleTimeout:       120 * time.Second,
			MaxHeaderBytes:    1 << 20,
		}
		go func() {
			logging.Error(srv.ListenAndServe())
		}()
	}

	return func(ctx context.Context) {
		srv.SetKeepAlivesEnabled(false)
		// Drain HTTP requests before tearing down the legacy device manager.
		if err := srv.Shutdown(ctx); err != nil {
			logging.Error(err)
		}
		if s.Config.DeviceMgr != nil {
			if err := s.Config.DeviceMgr.Shutdown(ctx); err != nil {
				logging.Error(err)
			}
		}
		if s.Config.PushMgr != nil {
			s.Config.PushMgr.Close(ctx)
		}
		if s.Config.UpdateMgr != nil {
			s.Config.UpdateMgr.Close(ctx)
		}
		if s.Config.SimulatorMgr != nil {
			_, _ = s.Config.SimulatorMgr.Close(ctx)
		}
		if s.Config.DB != nil {
			if err := s.Config.DB.Close(); err != nil {
				logging.Error(err)
			}
		}
	}, nil
}
