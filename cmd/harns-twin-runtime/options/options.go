package options

import (
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"time"

	"github.com/spf13/pflag"
	"sigs.k8s.io/yaml"

	"harns-platform/pkg/twin/auth"
	"harns-platform/pkg/twin/generic"
	"harns-platform/pkg/twin/storage"
)

// StorageOptions selects SQLite (default edge mode) or MySQL (platform mode).
type StorageOptions struct {
	Driver     string `json:"driver" yaml:"driver"`
	SQLitePath string `json:"sqlite-path" yaml:"sqlite-path"`
}

// SecurityOptions extends auth.Config with runtime identity and trusted reverse proxies.
type SecurityOptions struct {
	auth.Config    `json:",inline"`
	JWTSecret      string   `json:"jwt-secret" yaml:"jwt-secret"`
	TrustedProxies []string `json:"trusted-proxies" yaml:"trusted-proxies"`
}

type LicenseOptions struct {
	PublicKeyFile string `json:"public-key-file" yaml:"public-key-file"`
}

// ServerSection supports optional nested `server:` YAML keys alongside top-level fields.
type ServerSection struct {
	Host      string `json:"host" yaml:"host"`
	Port      string `json:"port" yaml:"port"`
	PublicURL string `json:"public-url" yaml:"public-url"`
	FileDir   string `json:"file-dir" yaml:"file-dir"`
	FrontDir  string `json:"front-dir" yaml:"front-dir"`
}

// Options holds all configuration fields for harns-twin-runtime.
type Options struct {
	ConfigFile              string              `json:"-" yaml:"-"`
	ConfigExplicit          bool                `json:"-" yaml:"-"`
	Port                    string              `json:"port" yaml:"port"`
	PublicURL               string              `json:"public-url" yaml:"public-url"`
	GracefulTimeout         string              `json:"graceful-timeout" yaml:"graceful-timeout"`
	MaxBodyBytes            int64               `json:"max-body-bytes" yaml:"max-body-bytes"`
	Migrate                 bool                `json:"migrate" yaml:"migrate"`
	UIDir                   string              `json:"ui-dir" yaml:"ui-dir"`
	DataDir                 string              `json:"data-dir" yaml:"data-dir"`
	FileDir                 string              `json:"file-dir" yaml:"file-dir"`
	LogDir                  string              `json:"log-dir" yaml:"log-dir"`
	ControlLogRetentionDays int                 `json:"control-log-retention-days" yaml:"control-log-retention-days"`
	Server                  ServerSection       `json:"server" yaml:"server"`
	Storage                 StorageOptions      `json:"storage" yaml:"storage"`
	MySQL                   storage.MySQLConfig `json:"mysql" yaml:"mysql"`
	Redis                   storage.RedisConfig `json:"redis" yaml:"redis"`
	Security                SecurityOptions     `json:"security" yaml:"security"`
	License                 LicenseOptions      `json:"license" yaml:"license"`
	CORS                    generic.CORSConfig  `json:"cors" yaml:"cors"`
}

func NewDefaultOptions() *Options {
	return &Options{
		ConfigFile:              defaultConfigFile(),
		Port:                    "32410",
		PublicURL:               "",
		GracefulTimeout:         "15s",
		MaxBodyBytes:            256 * 1024 * 1024,
		Migrate:                 true,
		UIDir:                   "front",
		DataDir:                 "data/harns-twin-runtime",
		FileDir:                 "file/harns-twin-runtime",
		LogDir:                  "logs/harns-twin-runtime",
		ControlLogRetentionDays: 30,
		Storage: StorageOptions{
			Driver: "sqlite",
		},
		License: LicenseOptions{PublicKeyFile: "etc/gateway/gateway-public.pem"},
		Security: SecurityOptions{
			Config: auth.Config{
				TokenHeader:    "Authorization",
				TokenSecret:    "harns-twin-runtime-dev-secret-change-in-prod-32b",
				ExpireMinutes:  120,
				RefreshMinutes: 15,
				MaxLoginFailed: 5,
				LockMinutes:    60,
			},
			TrustedProxies: []string{"127.0.0.1", "::1"},
		},
	}
}

func (o *Options) AddFlags(fs *pflag.FlagSet) {
	fs.StringVarP(&o.ConfigFile, "config", "c", o.ConfigFile, "Path to YAML configuration file")
	fs.StringVar(&o.Port, "port", o.Port, "HTTP listen port")
	fs.StringVar(&o.PublicURL, "public-url", o.PublicURL, "External public base URL for generated publish links")
	fs.StringVar(&o.Storage.Driver, "storage-driver", o.Storage.Driver, "Database driver: sqlite or mysql")
	fs.StringVar(&o.License.PublicKeyFile, "license-public-key-file", o.License.PublicKeyFile, "License verification public key PEM file")
	fs.IntVar(&o.ControlLogRetentionDays, "control-log-retention-days", o.ControlLogRetentionDays, "Control log retention days (default 30)")
}

func (o *Options) LoadFromFile() error {
	if strings.TrimSpace(o.ConfigFile) == "" {
		o.normalize()
		return nil
	}
	raw, err := os.ReadFile(o.ConfigFile)
	if err != nil {
		if !o.ConfigExplicit && os.IsNotExist(err) {
			o.normalize()
			return nil
		}
		return fmt.Errorf("read config %q: %w", o.ConfigFile, err)
	}
	if err := yaml.Unmarshal(raw, o); err != nil {
		return fmt.Errorf("parse config %q: %w", o.ConfigFile, err)
	}
	o.normalize()
	return nil
}

func (o *Options) normalize() {
	if o.Server.Port != "" && o.Port == "" {
		o.Port = o.Server.Port
	}
	if o.Server.PublicURL != "" && o.PublicURL == "" {
		o.PublicURL = o.Server.PublicURL
	}
	if o.Server.FileDir != "" {
		o.FileDir = o.Server.FileDir
	}
	if o.Server.FrontDir != "" {
		o.UIDir = o.Server.FrontDir
	}
	if o.Security.TokenSecret == "" && o.Security.JWTSecret != "" {
		o.Security.TokenSecret = o.Security.JWTSecret
	}
	o.PublicURL = strings.TrimRight(strings.TrimSpace(o.PublicURL), "/")
	if strings.TrimSpace(o.Storage.Driver) == "" {
		o.Storage.Driver = "sqlite"
	}
	if o.ControlLogRetentionDays <= 0 {
		o.ControlLogRetentionDays = 30
	}
}

func (o *Options) GracefulDuration() time.Duration {
	d, err := time.ParseDuration(o.GracefulTimeout)
	if err != nil || d <= 0 {
		return 15 * time.Second
	}
	return d
}

// ResolveRuntimeDirs turns relative paths into absolute paths rooted at the deployment home.
func (o *Options) ResolveRuntimeDirs() {
	home := runtimeHome()
	o.UIDir = resolveDir(home, o.UIDir)
	o.DataDir = resolveDir(home, o.DataDir)
	o.FileDir = resolveDir(home, o.FileDir)
	o.LogDir = resolveDir(home, o.LogDir)
	if strings.TrimSpace(o.Storage.SQLitePath) == "" {
		o.Storage.SQLitePath = filepath.Join(o.DataDir, "runtime.db")
	} else {
		o.Storage.SQLitePath = resolveDir(home, o.Storage.SQLitePath)
	}
}

func defaultConfigFile() string {
	candidates := []string{}
	if exe, err := os.Executable(); err == nil {
		if resolved, err := filepath.EvalSymlinks(exe); err == nil {
			exe = resolved
		}
		exeDir := filepath.Dir(exe)
		candidates = append(candidates,
			filepath.Join(exeDir, "config.yaml"),
			filepath.Join(exeDir, "..", "etc", "config.yaml"),
		)
	}
	candidates = append(candidates,
		"./etc/harns-twin-runtime/config.yaml",
		"./etc/config.yaml",
	)
	for _, candidate := range candidates {
		if _, err := os.Stat(candidate); err == nil {
			return candidate
		}
	}
	return ""
}

func runtimeHome() string {
	if exe, err := os.Executable(); err == nil {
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
