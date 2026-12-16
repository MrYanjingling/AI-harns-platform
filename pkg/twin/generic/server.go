package generic

import (
	"context"
	"errors"
	"fmt"
	"net/http"
	"strings"
	"time"

	"github.com/gin-gonic/gin"

	"harns-platform/pkg/twin/apis"
)

// CORSConfig controls HTTP Cross-Origin Resource Sharing behavior.
type CORSConfig struct {
	AllowedOrigins   []string `json:"allowed-origins" yaml:"allowed-origins"`
	AllowedMethods   []string `json:"allowed-methods" yaml:"allowed-methods"`
	AllowedHeaders   []string `json:"allowed-headers" yaml:"allowed-headers"`
	ExposeHeaders    []string `json:"expose-headers" yaml:"expose-headers"`
	AllowCredentials bool     `json:"allow-credentials" yaml:"allow-credentials"`
	MaxAgeSeconds    int      `json:"max-age-seconds" yaml:"max-age-seconds"`
}

// Server wraps a Gin engine and HTTP server lifecycle.
type Server struct {
	Router *gin.Engine
	Port   string
}

// DefaultEngine constructs a clean Gin router with TraceID and Logger middleware.
func DefaultEngine() *gin.Engine {
	r := gin.New()
	r.Use(TraceMiddleware(), gin.Logger())
	return r
}

// TraceMiddleware ensures every request carries an X-Trace-Id header.
func TraceMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		traceID := c.GetHeader("X-Trace-Id")
		if traceID == "" {
			traceID = apis.NewID()
		}
		c.Writer.Header().Set("X-Trace-Id", traceID)
		c.Set("traceId", traceID)
		c.Next()
	}
}

// CORS applies configured CORS headers and handles OPTIONS preflight requests.
func CORS(cfg CORSConfig) gin.HandlerFunc {
	allowOrigin := "*"
	if len(cfg.AllowedOrigins) > 0 {
		allowOrigin = strings.Join(cfg.AllowedOrigins, ", ")
	}
	allowMethods := "GET, POST, PUT, PATCH, DELETE, OPTIONS"
	if len(cfg.AllowedMethods) > 0 {
		allowMethods = strings.Join(cfg.AllowedMethods, ", ")
	}
	allowHeaders := "Authorization, Content-Type, X-Trace-Id"
	if len(cfg.AllowedHeaders) > 0 {
		allowHeaders = strings.Join(cfg.AllowedHeaders, ", ")
	}
	exposeHeaders := "X-Trace-Id"
	if len(cfg.ExposeHeaders) > 0 {
		exposeHeaders = strings.Join(cfg.ExposeHeaders, ", ")
	}
	return func(c *gin.Context) {
		h := c.Writer.Header()
		h.Set("Access-Control-Allow-Origin", allowOrigin)
		h.Set("Access-Control-Allow-Methods", allowMethods)
		h.Set("Access-Control-Allow-Headers", allowHeaders)
		h.Set("Access-Control-Expose-Headers", exposeHeaders)
		if cfg.AllowCredentials {
			h.Set("Access-Control-Allow-Credentials", "true")
		}
		if cfg.MaxAgeSeconds > 0 {
			h.Set("Access-Control-Max-Age", fmt.Sprintf("%d", cfg.MaxAgeSeconds))
		}
		if c.Request.Method == http.MethodOptions {
			c.AbortWithStatus(http.StatusNoContent)
			return
		}
		c.Next()
	}
}

// BodyLimit caps incoming request body size to protect server memory.
func BodyLimit(maxBytes int64) gin.HandlerFunc {
	if maxBytes <= 0 {
		return func(c *gin.Context) { c.Next() }
	}
	return func(c *gin.Context) {
		c.Request.Body = http.MaxBytesReader(c.Writer, c.Request.Body, maxBytes)
		c.Next()
	}
}

// Serve starts listening asynchronously and returns a graceful shutdown callback.
func (s *Server) Serve() (func(ctx context.Context), error) {
	srv := &http.Server{
		Addr:              ":" + s.Port,
		Handler:           s.Router,
		ReadHeaderTimeout: 10 * time.Second,
	}
	go func() {
		if err := srv.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
			fmt.Printf("http server error: %v\n", err)
		}
	}()
	return func(ctx context.Context) {
		_ = srv.Shutdown(ctx)
	}, nil
}
