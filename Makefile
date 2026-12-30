DBG_MAKEFILE ?=
ifeq ($(DBG_MAKEFILE),1)
	$(warning ***** starting Makefile for goal(s) "$(MAKECMDGOALS)")
	$(warning ***** $(shell date))
else
	# If we're not debugging the Makefile, don't echo recipes.
	MAKEFLAGS += -s
endif

# Old-skool build tools.
#
# Commonly used targets (see each target for more information):
#   all: Build code.
#   test: Run tests.
#   clean: Clean up.

# It's necessary to set this because some environments don't link sh -> bash.
SHELL := /usr/bin/env bash

# Define variables so `make --warn-undefined-variables` works.
PRINT_HELP ?=

# We don't need make's built-in rules.
MAKEFLAGS += --no-builtin-rules
.SUFFIXES:

# Constants used throughout.
.EXPORT_ALL_VARIABLES:
OUT_DIR ?= _output
BIN_DIR := $(OUT_DIR)/bin
GOPATH?=$(shell go env GOPATH)
RELEASE_PLATFORMS ?= linux/amd64 linux/arm64 darwin/amd64 darwin/arm64 windows/amd64

# This controls the verbosity of the build.  Higher numbers mean more output.
KUBE_VERBOSE ?= 1

define ALL_HELP_INFO
# Build code.
#
# Args:
#   WHAT: Directory names to build.  If any of these directories has a 'main'
#     package, the build will produce executable files under $(OUT_DIR)/bin.
#     If not specified, "everything" will be built.
#   GOFLAGS: Extra flags to pass to 'go' when building.
#   GOLDFLAGS: Extra linking flags passed to 'go' when building.
#   GOGCFLAGS: Additional go compile flags passed to 'go' when building.
#
# Example:
#   make
#   make all
#   make all WHAT=cmd/harnsgateway GOFLAGS=-v
#   make all GOLDFLAGS=""
#     Note: Specify GOLDFLAGS as an empty string for building unstripped binaries, which allows
#           you to use code debugging tools like delve. When GOLDFLAGS is unspecified, it defaults
#           to "-s -w -buildid=", which strips the symbol table, DWARF debug info and build id to
#           make the binary harder to reverse engineer. Other flags that can be used for GOLDFLAGS
#           are documented at https://golang.org/cmd/link/
endef
.PHONY: all
ifeq ($(PRINT_HELP),y)
all:
	@echo "$$ALL_HELP_INFO"
else
all: verify-golang
	hack/make-rules/build.sh $(WHAT)
endif

define PACKAGE_HELP_INFO
# Build code and package binaries, UI assets and etc/ config into a zip archive.
#
# Args:
#   WHAT: Directory names to build.
#   GOFLAGS: Extra flags to pass to 'go' when building.
#   GOLDFLAGS: Extra linking flags passed to 'go' when building.
#   GOGCFLAGS: Additional go compile flags passed to 'go' when building.
#   UI_BUILD: Set to 0 to skip the frontend build and package an existing
#     ui/<module>/dist when present. Default: 1.
#   UI_MODULES: UI modules to include. Default: host (主应用)。
#     前端模块单独打包示例: make package UI_MODULES="platform-ui gateway-ui"
#
# Example:
#   make package
#   make package UI_BUILD=0
#   make package UI_MODULES="platform-ui"
endef
.PHONY: package
ifeq ($(PRINT_HELP),y)
package:
	@echo "$$PACKAGE_HELP_INFO"
else
package: verify-golang
	hack/make-rules/package.sh $(WHAT)
endif

define RELEASE_HELP_INFO
# Build release archives for Linux, macOS and Windows.
#
# Args:
#   WHAT: Directory names to build.
#   RELEASE_PLATFORMS: Space-separated GOOS/GOARCH pairs. Default:
#     linux/amd64 linux/arm64 darwin/amd64 darwin/arm64 windows/amd64
#   UI_BUILD: Set to 0 to reuse existing ui/<module>/dist. Default: 1.
#   UI_MODULES: UI modules to include. Default: host.
#
# Example:
#   make release
#   make release RELEASE_PLATFORMS="linux/amd64 darwin/arm64 windows/amd64"
#   make release UI_BUILD=0
endef
.PHONY: release
ifeq ($(PRINT_HELP),y)
release:
	@echo "$$RELEASE_HELP_INFO"
else
release: export HARNSGATEWAY_BUILD_PLATFORMS := $(RELEASE_PLATFORMS)
release: verify-golang
	hack/make-rules/release.sh $(WHAT)
endif

define CHECK_TEST_HELP_INFO
# Build and run tests.
#
# Args:
#   WHAT: Directory names to test.  All *_test.go files under these
#     directories will be run.  If not specified, "everything" will be tested.
#   TESTS: Same as WHAT.
#   KUBE_COVER: Whether to run tests with code coverage. Set to 'y' to enable coverage collection.
#   GOFLAGS: Extra flags to pass to 'go' when building.
#   GOLDFLAGS: Extra linking flags to pass to 'go' when building.
#   GOGCFLAGS: Additional go compile flags passed to 'go' when building.
#
# Example:
#   make check
#   make test
#   make check WHAT=./pkg/harnsgateway GOFLAGS=-v
endef

.PHONY: verify-golang
verify-golang:
	hack/verify-golang.sh

.PHONY: test
test: verify-golang
	go test -vet=off ./...

.PHONY: lint
lint: verify-golang
	@echo "check gofmt ..."
	gofmt -l cmd pkg migrations
	@echo "check go vet ..."
	go vet $(shell go list ./... | grep -v '/pkg/tsdb/')

.PHONY: check
check: lint test

.PHONY: fmt
fmt:
	gofmt -w cmd pkg migrations


.PHONY: ota
ota: verify-golang
	hack/make-rules/ota.sh $(WHAT)
.PHONY: clean
clean:
	@chmod -R u+w $(OUT_DIR) 2>/dev/null || true
	rm -rf $(OUT_DIR)

.PHONY: gateway-ui gateway
gateway-ui:
	cd ui && pnpm install --frozen-lockfile && pnpm --filter @harns/gateway-ui build

gateway: gateway-ui
	go run ./cmd/gateway -c ./etc/gateway/config.yaml

.PHONY: harns-twin-studio-ui harns-twin-studio harns-twin-studio-dev harns-twin-runtime-ui harns-twin-runtime harns-twin-runtime-dev twin-ui twin twin-dev
harns-twin-studio-ui:
	cd ui/twin && pnpm install --frozen-lockfile && pnpm --filter @twin-studio/studio build

harns-twin-studio: harns-twin-studio-ui
	go run ./cmd/harns-twin-studio -c ./etc/harns-twin-studio/config.yaml

harns-twin-studio-dev:
	@test -f etc/harns-twin-studio/config.yaml || { echo "missing etc/harns-twin-studio/config.yaml (see etc/harns-twin-studio/config.package.yaml)" >&2; exit 1; }
	@trap 'kill $$backend 2>/dev/null || true' EXIT INT TERM; \
	go run ./cmd/harns-twin-studio -c ./etc/harns-twin-studio/config.yaml & \
	backend=$$!; \
	cd ui/twin && pnpm dev:studio

harns-twin-runtime-ui:
	cd ui/twin && pnpm install --frozen-lockfile && pnpm --filter @twin-studio/runtime build

harns-twin-runtime: harns-twin-runtime-ui
	go run ./cmd/harns-twin-runtime -c ./etc/harns-twin-runtime/config.yaml

harns-twin-runtime-dev:
	@trap 'kill $$backend 2>/dev/null || true' EXIT INT TERM; \
	go run ./cmd/harns-twin-runtime -c ./etc/harns-twin-runtime/config.yaml & \
	backend=$$!; \
	cd ui/twin && pnpm dev:runtime

twin-ui: harns-twin-studio-ui
twin: harns-twin-studio
twin-dev: harns-twin-studio-dev
