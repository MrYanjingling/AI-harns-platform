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

	"github.com/spf13/cobra"

	"harns-platform/cmd/harns-twin-runtime/config"
	"harns-platform/cmd/harns-twin-runtime/options"
	"harns-platform/pkg/twin/generic"
	"harns-platform/pkg/twin/logging"
	"harns-platform/pkg/twinruntime/web"
)

const ComponentRuntime = "harns-twin-runtime"

func NewRuntimeCmd() *cobra.Command {
	o := options.NewDefaultOptions()
	cmd := &cobra.Command{
		Use:   ComponentRuntime,
		Short: "Harns Twin Runtime lightweight digital twin viewer & runtime server",
		RunE: func(cmd *cobra.Command, _ []string) error {
			o.ConfigExplicit = cmd.Flags().Changed("config")
			savedPort, _ := cmd.Flags().GetString("port")
			savedDriver, _ := cmd.Flags().GetString("storage-driver")
			savedPublicURL, _ := cmd.Flags().GetString("public-url")

			if err := o.LoadFromFile(); err != nil {
				return err
			}
			if cmd.Flags().Changed("port") && savedPort != "" {
				o.Port = savedPort
			}
			if cmd.Flags().Changed("storage-driver") && savedDriver != "" {
				o.Storage.Driver = savedDriver
			}
			if cmd.Flags().Changed("public-url") {
				o.PublicURL = strings.TrimRight(strings.TrimSpace(savedPublicURL), "/")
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
			log.Printf("[%s] frontend assets not found at %q (API mode still active)", ComponentRuntime, o.UIDir)
		}
	}

	ctx := context.Background()
	cfg, err := config.Build(ctx, o)
	if err != nil {
		return err
	}
	defer cfg.Close()

	srv, err := web.NewServer(generic.DefaultEngine(), web.Dependencies{
		Port:                    o.Port,
		PublicURL:               o.PublicURL,
		MaxBodyBytes:            o.MaxBodyBytes,
		CORS:                    o.CORS,
		Security:                o.Security.Config,
		TrustedProxies:          o.Security.TrustedProxies,
		UIDir:                   o.UIDir,
		DataDir:                 o.DataDir,
		FileDir:                 o.FileDir,
		ControlLogRetentionDays: o.ControlLogRetentionDays,
		StorageDriver:           cfg.Driver,
		DB:                      cfg.DB,
		Redis:                   cfg.Redis,
		LicensePublicKeyFile:    o.License.PublicKeyFile,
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
	log.Printf("[%s] HTTP server started on :%s (driver=%s)", ComponentRuntime, o.Port, cfg.Driver)

	sigCh := make(chan os.Signal, 1)
	signal.Notify(sigCh, syscall.SIGINT, syscall.SIGTERM)
	<-sigCh

	shutdownCtx, cancel := context.WithTimeout(context.Background(), o.GracefulDuration())
	defer cancel()
	shutdown(shutdownCtx)
	srv.StopBackground()
	log.Printf("[%s] server stopped gracefully", ComponentRuntime)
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
	f, err := os.OpenFile(filepath.Join(dir, "harns-twin-runtime.log"), os.O_CREATE|os.O_WRONLY|os.O_APPEND, 0o644)
	if err != nil {
		return nil, fmt.Errorf("open log file: %w", err)
	}
	mw := io.MultiWriter(os.Stdout, f)
	log.SetOutput(mw)
	logging.SetLogger(logging.NewLogger(logging.FormatText, mw))
	return f, nil
}
