package options

import (
	"fmt"
	"os"
	"path/filepath"
	"time"

	"github.com/spf13/pflag"
	"sigs.k8s.io/yaml"

	"harns-platform/pkg/twin/auth"
	"harns-platform/pkg/twin/generic"
	"harns-platform/pkg/twin/publish"
	"harns-platform/pkg/twin/storage"
)

// Options holds all configuration fields loaded from YAML and CLI flags.
type Options struct {
	ConfigFile      string                      `json:"-" yaml:"-"`
	Port            string                      `json:"port" yaml:"port"`
	GracefulTimeout string                      `json:"graceful-timeout" yaml:"graceful-timeout"`
	MaxBodyBytes    int64                       `json:"max-body-bytes" yaml:"max-body-bytes"`
	Migrate         bool                        `json:"migrate" yaml:"migrate"`
	UIDir           string                      `json:"ui-dir" yaml:"ui-dir"`
	DataDir         string                      `json:"data-dir" yaml:"data-dir"`
	FileDir         string                      `json:"file-dir" yaml:"file-dir"`
	LogDir          string                      `json:"log-dir" yaml:"log-dir"`
	MySQL           storage.MySQLConfig         `json:"mysql" yaml:"mysql"`
	Redis           storage.RedisConfig         `json:"redis" yaml:"redis"`
	MinIO           storage.MinIOConfig         `json:"minio" yaml:"minio"`
	Security        auth.Config                 `json:"security" yaml:"security"`
	CORS            generic.CORSConfig          `json:"cors" yaml:"cors"`
	Runtime         publish.RuntimeTargetConfig `json:"runtime" yaml:"runtime"`
}

func NewDefaultOptions() *Options {
	return &Options{
		ConfigFile:      defaultConfigFile(),
		Port:            "32400",
		GracefulTimeout: "15s",
		MaxBodyBytes:    10 * 1024 * 1024,
		Migrate:         true,
		UIDir:           "front",
		DataDir:         "data",
		FileDir:         "file",
		LogDir:          "logs",
		Security: auth.Config{
			TokenHeader:    "Authorization",
			TokenSecret:    "ai-harns-twin-dev-secret-change-in-production-32b",
			ExpireMinutes:  60,
			RefreshMinutes: 10,
			MaxLoginFailed: 5,
			LockMinutes:    60,
		},
	}
}

func (o *Options) AddFlags(fs *pflag.FlagSet) {
	fs.StringVarP(&o.ConfigFile, "config", "c", o.ConfigFile, "Path to YAML configuration file")
	fs.StringVar(&o.Port, "port", o.Port, "HTTP listen port")
}

func (o *Options) LoadFromFile() error {
	if o.ConfigFile == "" {
		return nil
	}
	raw, err := os.ReadFile(o.ConfigFile)
	if err != nil {
		return fmt.Errorf("read config %q: %w", o.ConfigFile, err)
	}
	if err := yaml.Unmarshal(raw, o); err != nil {
		return fmt.Errorf("parse config %q: %w", o.ConfigFile, err)
	}
	return nil
}

func (o *Options) GracefulDuration() time.Duration {
	d, err := time.ParseDuration(o.GracefulTimeout)
	if err != nil || d <= 0 {
		return 15 * time.Second
	}
	return d
}

// ResolveRuntimeDirs turns the configured relative directories into absolute
// paths rooted at the executable's deployment home (the parent of bin/), or the
// current working directory when running from source.
func (o *Options) ResolveRuntimeDirs() {
	home := runtimeHome()
	o.UIDir = resolveDir(home, o.UIDir)
	o.DataDir = resolveDir(home, o.DataDir)
	o.FileDir = resolveDir(home, o.FileDir)
	o.LogDir = resolveDir(home, o.LogDir)
}

func defaultConfigFile() string {
	const repoDevConfig = "./etc/harns-twin-studio/config.yaml"
	const localDevConfig = "./etc/config.yaml"
	if exe, err := os.Executable(); err == nil {
		if resolved, err := filepath.EvalSymlinks(exe); err == nil {
			exe = resolved
		}
		exeDir := filepath.Dir(exe)
		for _, candidate := range []string{
			filepath.Join(exeDir, "config.yaml"),
			filepath.Join(exeDir, "..", "etc", "config.yaml"),
		} {
			if _, err := os.Stat(candidate); err == nil {
				return candidate
			}
		}
	}
	for _, candidate := range []string{repoDevConfig, localDevConfig} {
		if _, err := os.Stat(candidate); err == nil {
			return candidate
		}
	}
	return repoDevConfig
}

func runtimeHome() string {
	exe, err := os.Executable()
	if err == nil {
		if resolved, err := filepath.EvalSymlinks(exe); err == nil {
			exe = resolved
		}
		exeDir := filepath.Dir(exe)
		if filepath.Base(exeDir) == "bin" {
			return filepath.Dir(exeDir)
		}
	}
	if cwd, err := os.Getwd(); err == nil {
		return cwd
	}
	return "."
}

func resolveDir(home, dir string) string {
	if dir == "" {
		return ""
	}
	if filepath.IsAbs(dir) {
		return filepath.Clean(dir)
	}
	return filepath.Join(home, dir)
}
