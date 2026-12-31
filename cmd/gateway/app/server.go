package app

import (
	"context"
	"fmt"
	"net"
	"os"
	"os/signal"
	"sort"
	"strings"
	"syscall"
	"time"

	"github.com/spf13/cobra"
	"github.com/spf13/pflag"
	"harns-platform/cmd/gateway/options"
	"harns-platform/pkg/gateway/usermgr"
	"harns-platform/pkg/gateway/web"
	"harns-platform/pkg/generic"
	baseoptions "harns-platform/pkg/generic/options"
	"harns-platform/pkg/logging"
	"harns-platform/pkg/version"
	"harns-platform/pkg/version/verflag"
	utilserrors "k8s.io/apimachinery/pkg/util/errors"
)

const (
	ComponentGateway = "harns-gateway"
)

func NewGatewayCmd() *cobra.Command {
	cleanFlagSet := pflag.NewFlagSet(ComponentGateway, pflag.ContinueOnError)
	o := options.NewDefaultOptions()
	cmd := &cobra.Command{
		Use:                ComponentGateway,
		Long:               `The harns gateway manages the device, collect and control.`,
		DisableFlagParsing: true,
		RunE: func(cmd *cobra.Command, args []string) error {
			// initial flag parse, since we disable cobra's flag parsing
			if err := cleanFlagSet.Parse(args); err != nil {
				logging.ErrorS(err, "Failed to parse flag")
				_ = cmd.Usage()
				os.Exit(1)
			}

			// check if there are non-flag arguments in the command line
			cmds := cleanFlagSet.Args()
			if len(cmds) > 0 {
				logging.ErrorS(nil, "Unknown command", "command", cmds[0])
				_ = cmd.Usage()
				os.Exit(1)
			}

			verflag.PrintAndExitIfRequested()
			// short-circuit on help
			baseoptions.PrintHelpAndExitIfRequested(cmd, cleanFlagSet)

			// short-circuit on defaultconfig
			baseoptions.PrintDefaultConfigAndExitIfRequested(options.NewDefaultOptions(), cleanFlagSet)

			// short-circuit on verflag
			verflag.PrintAndExitIfRequested()

			if err := baseoptions.ParseAndApplyConfigFile(o, args); err != nil {
				return err
			}
			if err := options.ApplyEnvOverrides(o, cleanFlagSet.Changed("port")); err != nil {
				return err
			}

			if errs := options.Validate(o); len(errs) != 0 {
				return utilserrors.NewAggregate(errs)
			}

			// To help debugging, immediately log version
			logging.Infof("Version: %+v", version.Get())
			return run(o)
		},
	}

	verflag.AddFlags(cleanFlagSet)
	o.AddFlags(cleanFlagSet)
	o.AddBaseFlags(cmd, cleanFlagSet)

	return cmd
}

func run(o *options.Options) error {
	stopCh := make(chan struct{})

	c, err := o.Config(stopCh)
	if err != nil {
		return err
	}

	// exit, err := startServer(generic.Default(), o, &c.ModelConfig)
	server, err := web.NewServer(generic.Default(), o, c)
	if err != nil {
		if c.DB != nil {
			_ = c.DB.Close()
		}
		return err
	}

	exit, err := server.Serve()
	if err != nil {
		if c.DB != nil {
			_ = c.DB.Close()
		}
		return err
	}
	if c.UpdateMgr != nil {
		c.UpdateMgr.MarkRunning()
	}
	logging.V(1).InfoS("Server started", "port", o.Port)
	printStartupInfo(o)
	// Graceful shutdown
	// Wait for interrupt signal to gracefully shutdown the server
	exitCh := make(chan os.Signal, 1)
	// kill (no param) default send syscall.SIGTERM
	// kill -2 is syscall.SIGINT
	// kill -9 is syscall.SIGKILL but can't be catch, so don't need add it
	signal.Notify(exitCh, syscall.SIGINT, syscall.SIGTERM)
	<-exitCh
	ctx, cancel := context.WithTimeout(context.Background(), o.Wait.Duration())
	defer cancel()

	exit(ctx)
	close(stopCh)

	return nil
}

func startupPort(o *options.Options) string {
	port := strings.TrimSpace(o.Port)
	port = strings.TrimPrefix(port, ":")
	if port == "" {
		return "32200"
	}
	return port
}

func startupScheme(o *options.Options) string {
	if strings.TrimSpace(o.CertFile) != "" && strings.TrimSpace(o.KeyFile) != "" {
		return "https"
	}
	return "http"
}

func primaryLANIP() string {
	conn, err := net.DialTimeout("udp4", "8.8.8.8:80", 2*time.Second)
	if err != nil {
		return ""
	}
	defer func() { _ = conn.Close() }()
	addr, ok := conn.LocalAddr().(*net.UDPAddr)
	if !ok || addr.IP == nil {
		return ""
	}
	ip := addr.IP.To4()
	if ip == nil || ip.IsLoopback() || ip.IsLinkLocalUnicast() {
		return ""
	}
	return ip.String()
}

func localAccessIPs() []string {
	ips := []string{"127.0.0.1"}
	if lan := primaryLANIP(); lan != "" {
		return append(ips, lan)
	}
	addrs, err := net.InterfaceAddrs()
	if err != nil {
		return ips
	}
	var lan []string
	seen := map[string]struct{}{"127.0.0.1": {}}
	for _, addr := range addrs {
		ipNet, ok := addr.(*net.IPNet)
		if !ok {
			continue
		}
		ip := ipNet.IP.To4()
		if ip == nil || ip.IsLoopback() || ip.IsLinkLocalUnicast() {
			continue
		}
		text := ip.String()
		if _, exists := seen[text]; exists {
			continue
		}
		seen[text] = struct{}{}
		lan = append(lan, text)
	}
	sort.Strings(lan)
	if len(lan) > 0 {
		return append(ips, lan[0])
	}
	return ips
}

func startupAccessURLs(o *options.Options) []string {
	scheme := startupScheme(o)
	port := startupPort(o)
	ips := localAccessIPs()
	urls := make([]string, 0, len(ips))
	for _, ip := range ips {
		urls = append(urls, fmt.Sprintf("%s://%s", scheme, net.JoinHostPort(ip, port)))
	}
	return urls
}

func printStartupInfo(o *options.Options) {
	urls := startupAccessURLs(o)
	url := urls[len(urls)-1]
	fmt.Fprintf(os.Stdout, "Access URL: %s  %s/%s\n", url, usermgr.SuperuserName, usermgr.SuperuserPassword)
}
