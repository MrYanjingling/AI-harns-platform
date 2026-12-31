#!/usr/bin/env bash

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "${ROOT}"

REGISTRY="${REGISTRY:-docker.io/youliker}"
IMAGE_NAME="${IMAGE_NAME:-harns-gateway}"
TAG_WAS_SET=0
if [[ -n "${TAG:-}" || -n "${VERSION:-}" ]]; then
  TAG_WAS_SET=1
fi
TAG="${TAG:-${VERSION:-}}"
PLATFORMS="${PLATFORMS:-linux/amd64,linux/arm64}"
PUSH="${PUSH:-0}"
NO_CACHE="${NO_CACHE:-0}"
DOCKERFILE="${DOCKERFILE:-Dockerfile.gateway}"
BASE_IMAGE_PREFIX="${BASE_IMAGE_PREFIX:-docker.io/library}"
BUILD_HTTP_PROXY="${BUILD_HTTP_PROXY:-}"

usage() {
  cat <<'USAGE'
Build and optionally push the Harns Gateway container image.

Usage:
  hack/build-gateway-image.sh [options]

Options:
  --registry <prefix>      Registry/repository prefix, e.g. registry.example.com/harns
  --image <name>           Image name (default: harns-gateway)
  --tag <tag>              Build/push <tag> and :latest. If omitted, only :latest.
  --platform <platforms>   Buildx platforms (default: linux/amd64,linux/arm64)
  --push                   Push image after build
  --no-push                Do not push (default; loads single-platform image)
  --no-cache               Disable Docker build cache
  --base-image-prefix <p>  Base image prefix (default: docker.io/library)
  --build-proxy <url>      Proxy URL for RUN steps, e.g. http://host.docker.internal:1087
  -h, --help               Show this help

Defaults:
  REGISTRY=docker.io/youliker, IMAGE_NAME=harns-gateway,
  PLATFORMS=linux/amd64,linux/arm64

Environment variables with the same names are also supported: REGISTRY, IMAGE_NAME,
TAG/VERSION, PLATFORMS, PUSH, NO_CACHE, DOCKERFILE.
Set REGISTRY_USERNAME and REGISTRY_PASSWORD to run docker login before pushing.
Examples:
  hack/build-gateway-image.sh --push
  hack/build-gateway-image.sh --tag v1.0.0 --push
  hack/build-gateway-image.sh --platform linux/amd64 --no-push
USAGE
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --registry)
      REGISTRY="${2:?missing value for --registry}"
      shift 2
      ;;
    --image)
      IMAGE_NAME="${2:?missing value for --image}"
      shift 2
      ;;
    --tag)
      TAG="${2:?missing value for --tag}"
      TAG_WAS_SET=1
      shift 2
      ;;
    --platform)
      PLATFORMS="${2:?missing value for --platform}"
      shift 2
      ;;
    --push)
      PUSH=1
      shift
      ;;
    --no-push)
      PUSH=0
      shift
      ;;
    --no-cache)
      NO_CACHE=1
      shift
      ;;
    --base-image-prefix)
      BASE_IMAGE_PREFIX="${2:?missing value for --base-image-prefix}"
      shift 2
      ;;
    --build-proxy)
      BUILD_HTTP_PROXY="${2:?missing value for --build-proxy}"
      shift 2
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      echo "Unknown option: $1" >&2
      usage >&2
      exit 2
      ;;
  esac
done

if ! command -v docker >/dev/null 2>&1; then
  echo "docker is required" >&2
  exit 1
fi
if ! docker buildx version >/dev/null 2>&1; then
  echo "docker buildx is required" >&2
  exit 1
fi

if [[ "${TAG_WAS_SET}" != "1" ]]; then
  TAG="latest"
fi
TAG="${TAG//[^A-Za-z0-9_.-]/-}"
TAG="${TAG:-latest}"
GIT_COMMIT="$(git rev-parse --short=12 HEAD 2>/dev/null || echo unknown)"
BUILD_DATE="$(date -u +%Y-%m-%dT%H:%M:%SZ)"

REGISTRY="${REGISTRY%/}"
IMAGE_NAME="${IMAGE_NAME%/}"
if [[ -n "${REGISTRY}" ]]; then
  IMAGE_REPO="${REGISTRY}/${IMAGE_NAME}"
else
  IMAGE_REPO="${IMAGE_NAME}"
fi

if [[ "${PUSH}" == "1" && -n "${REGISTRY_USERNAME:-}" && -n "${REGISTRY_PASSWORD:-}" ]]; then
  LOGIN_HOST="${REGISTRY%%/*}"
  if [[ -z "${LOGIN_HOST}" ]]; then
    echo "Cannot derive registry host for docker login" >&2
    exit 1
  fi
  printf '%s' "${REGISTRY_PASSWORD}" | docker login "${LOGIN_HOST}" \
    --username "${REGISTRY_USERNAME}" --password-stdin
fi

if [[ "${PUSH}" != "1" && "${PLATFORMS}" == *","* ]]; then
  echo "Multi-platform build requires --push; use --platform linux/amd64 (or linux/arm64) with --no-push for a local image" >&2
  exit 1
fi

build_args=(
  buildx build
  --file "${DOCKERFILE}"
  --platform "${PLATFORMS}"
  --build-arg "VERSION=${TAG}"
  --build-arg "GIT_COMMIT=${GIT_COMMIT}"
  --build-arg "BUILD_DATE=${BUILD_DATE}"
  --build-arg "BASE_IMAGE_PREFIX=${BASE_IMAGE_PREFIX}"
  --tag "${IMAGE_REPO}:${TAG}"
)
if [[ -n "${BUILD_HTTP_PROXY}" ]]; then
  build_args+=(
    --build-arg "HTTP_PROXY=${BUILD_HTTP_PROXY}"
    --build-arg "HTTPS_PROXY=${BUILD_HTTP_PROXY}"
    --build-arg "http_proxy=${BUILD_HTTP_PROXY}"
    --build-arg "https_proxy=${BUILD_HTTP_PROXY}"
    --build-arg "NO_PROXY=localhost,127.0.0.1,.internal"
    --build-arg "no_proxy=localhost,127.0.0.1,.internal"
  )
fi
if [[ "${TAG}" != "latest" ]]; then
  build_args+=(--tag "${IMAGE_REPO}:latest")
fi
if [[ "${NO_CACHE}" == "1" ]]; then
  build_args+=(--no-cache)
fi
if [[ "${PUSH}" == "1" ]]; then
  build_args+=(--push)
else
  build_args+=(--load)
fi
build_args+=(.)

echo "Building ${IMAGE_REPO}:${TAG} for ${PLATFORMS}"
docker "${build_args[@]}"

if [[ "${PUSH}" == "1" ]]; then
  echo "Pushed ${IMAGE_REPO}:${TAG}"
  if [[ "${TAG}" != "latest" ]]; then
    echo "Pushed ${IMAGE_REPO}:latest"
  fi
else
  echo "Built local image ${IMAGE_REPO}:${TAG}"
  if [[ "${TAG}" != "latest" ]]; then
    echo "Tagged local image ${IMAGE_REPO}:latest"
  fi
fi
