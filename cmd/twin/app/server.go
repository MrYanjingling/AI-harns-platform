package app

import (
	"context"
	"fmt"
	"io"
	"log"
	"os"
	"os/signal"
	"path/filepath"
	"strings"
	"syscall"
	"time"

	"github.com/spf13/cobra"

	"harns-platform/cmd/twin/config"
	"harns-platform/cmd/twin/options"
	"harns-platform/pkg/twin/generic"
	"harns-platform/pkg/twin/hgtoken"
	"harns-platform/pkg/twin/logging"
	"harns-platform/pkg/twin/web"
)

const ComponentTwin = "ai-harns-twin"

func NewTwinCmd() *cobra.Command {
	o := options.NewDefaultOptions()
	cmd := &cobra.Command{
		Use:   ComponentTwin,
		Short: "AI-harns-twin digital twin backend server",
		RunE: func(cmd *cobra.Command, args []string) error {
			if err := o.LoadFromFile(); err != nil {
				return err
			}
			// Allow explicit --port flag to override YAML config.
			if cmd.Flags().Changed("port") {
				if p, err := cmd.Flags().GetString("port"); err == nil && p != "" {
					o.Port = p
				}
			}
			o.ResolveRuntimeDirs()
			return run(o)
		},
	}
	o.AddFlags(cmd.Flags())
	return cmd
}

func run(o *options.Options) error {
	if err := ensureRuntimeDirs(o); err != nil {
		return err
	}
	logFile, err := setupLogging(o.LogDir)
	if err != nil {
		return err
	}
	if logFile != nil {
		defer func() { _ = logFile.Close() }()
	}
	if o.UIDir != "" {
		if _, err := os.Stat(filepath.Join(o.UIDir, "index.html")); err != nil {
			log.Printf("[%s] frontend assets not found at %q: %v", ComponentTwin, o.UIDir, err)
		}
	}

	ctx := context.Background()
	cfg, err := config.Build(ctx, o)
	if err != nil {
		return err
	}
	defer cfg.Close()

	var hgSigner *hgtoken.Signer
	if strings.TrimSpace(o.HarnsGateway.APIPrivateKeyFile) != "" {
		signer, err := hgtoken.NewSigner(
			o.HarnsGateway.APIPrivateKeyFile,
			o.HarnsGateway.TokenIssuer,
			time.Duration(o.HarnsGateway.TokenTTLMinutes)*time.Minute,
		)
		if err != nil {
			return err
		}
		hgSigner = signer
	}

	srv, err := web.NewServer(generic.DefaultEngine(), web.Dependencies{
		Port:              o.Port,
		MaxBodyBytes:      o.MaxBodyBytes,
		CORS:              o.CORS,
		Security:          o.Security,
		UIDir:             o.UIDir,
		FileDir:           o.FileDir,
		DB:                cfg.DB,
		Redis:             cfg.Redis,
		MinIO:             cfg.MinIO,
		MinIOBucket:       cfg.MinIOBucket,
		HarnsGatewayToken: hgSigner,
	})
	if err != nil {
		return err
	}

	srv.StartBackground(ctx)

	shutdown, err := srv.Serve()
	if err != nil {
		srv.StopBackground()
		return err
	}
	log.Printf("[%s] HTTP server started on :%s", ComponentTwin, o.Port)

	sigCh := make(chan os.Signal, 1)
	signal.Notify(sigCh, syscall.SIGINT, syscall.SIGTERM)
	<-sigCh

	shutdownCtx, cancel := context.WithTimeout(context.Background(), o.GracefulDuration())
	defer cancel()
	shutdown(shutdownCtx)
	srv.StopBackground()
	log.Printf("[%s] server stopped gracefully", ComponentTwin)
	return nil
}

func ensureRuntimeDirs(o *options.Options) error {
	for _, dir := range []string{o.DataDir, o.FileDir, o.LogDir} {
		if dir == "" {
			continue
		}
		if err := os.MkdirAll(dir, 0o755); err != nil {
			return fmt.Errorf("create dir %q: %w", dir, err)
		}
	}
	return nil
}

func setupLogging(dir string) (*os.File, error) {
	if dir == "" {
		return nil, nil
	}
	f, err := os.OpenFile(filepath.Join(dir, "harns-twin.log"), os.O_CREATE|os.O_WRONLY|os.O_APPEND, 0o644)
	if err != nil {
		return nil, fmt.Errorf("open log file: %w", err)
	}
	mw := io.MultiWriter(os.Stdout, f)
	log.SetOutput(mw)
	logging.SetLogger(logging.NewLogger(logging.FormatText, mw))
	return f, nil
}
