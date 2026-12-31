#!/usr/bin/env bash

set -o errexit
set -o nounset
set -o pipefail

HARNSGATEWAY_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd -P)"
source "${HARNSGATEWAY_ROOT}/hack/lib/init.sh"

PACKAGE_NAME="${PACKAGE_NAME:-AI-harns-platform}"
GO_MODULES=("gateway" "platform" "harns-twin-studio" "harns-twin-runtime" "eam" "ems")
UI_MODULES="${UI_MODULES:-host gateway-ui}"
UI_BUILD="${UI_BUILD:-1}"
RELEASE_PLATFORMS="${RELEASE_PLATFORMS:-linux/amd64 linux/arm64 darwin/amd64 darwin/arm64 windows/amd64}"

IFS=" " read -ra platforms <<< "${RELEASE_PLATFORMS}"
if [[ ${#platforms[@]} -eq 0 ]]; then
  echo "Error: RELEASE_PLATFORMS is empty" >&2
  exit 1
fi

if ! command -v zip >/dev/null 2>&1; then
  echo "Error: zip is required for release packaging" >&2
  exit 1
fi

ui_cache="${HARNSGATEWAY_OUTPUT}/release-ui"
release_dir="${HARNSGATEWAY_OUTPUT}/release"

rm -rf "${ui_cache}" "${release_dir}"
mkdir -p "${ui_cache}" "${release_dir}"

build_ui() {
  if [[ "${UI_BUILD}" == "0" ]]; then
    return 0
  fi
  if ! command -v pnpm >/dev/null 2>&1; then
    echo "Error: pnpm is required (set UI_BUILD=0 to use existing dist)" >&2
    exit 1
  fi

  IFS=" " read -ra ui_modules <<< "${UI_MODULES}"
  for module in "${ui_modules[@]}"; do
    local ui_src="${HARNSGATEWAY_ROOT}/ui/${module}"
    local ui_out="${ui_cache}/${module}"
    if [[ ! -f "${ui_src}/package.json" ]]; then
      echo "UI module '${module}' has no package.json, skipping build"
      continue
    fi
    echo "Building UI module '${module}'"
    (
      cd "${ui_src}"
      pnpm install --frozen-lockfile
      pnpm build
    )
    if [[ ! -d "${ui_src}/dist" ]]; then
      echo "Error: UI module '${module}' produced no dist/" >&2
      exit 1
    fi
    mkdir -p "${ui_out}"
    cp -Rp "${ui_src}/dist/." "${ui_out}/"
  done

  local twin_src="${HARNSGATEWAY_ROOT}/ui/twin"
  if [[ -d "${twin_src}" ]]; then
    echo "Building UI modules 'twin-studio' and 'twin-runtime'"
    (
      cd "${twin_src}"
      pnpm install --frozen-lockfile
      pnpm --filter @twin-studio/studio build
      pnpm --filter @twin-studio/runtime build
    )
    if [[ ! -d "${twin_src}/apps/studio/dist" ]]; then
      echo "Error: twin-studio produced no dist/" >&2
      exit 1
    fi
    if [[ ! -d "${twin_src}/apps/runtime/dist" ]]; then
      echo "Error: twin-runtime produced no dist/" >&2
      exit 1
    fi
    mkdir -p "${ui_cache}/harns-twin-studio" "${ui_cache}/harns-twin-runtime"
    cp -Rp "${twin_src}/apps/studio/dist/." "${ui_cache}/harns-twin-studio/"
    cp -Rp "${twin_src}/apps/runtime/dist/." "${ui_cache}/harns-twin-runtime/"
  fi
}

copy_plugins() {
  local staging_dir=$1
  local plugins_src="${HARNSGATEWAY_ROOT}/plugins"
  if [[ -d "${plugins_src}" ]]; then
    mkdir -p "${staging_dir}/gateway/plugins"
    cp -Rp "${plugins_src}/." "${staging_dir}/gateway/plugins/"
  fi
}

copy_ui() {
  local staging_dir=$1
  IFS=" " read -ra ui_modules <<< "${UI_MODULES}"
  for module in "${ui_modules[@]}"; do
    local ui_src="${HARNSGATEWAY_ROOT}/ui/${module}"
    local ui_cache_dir="${ui_cache}/${module}"
    local ui_dest="${staging_dir}/ui/${module}"
    if [[ "${module}" == "gateway-ui" ]]; then
      ui_dest="${staging_dir}/gateway/ui/gateway-ui"
    fi
    mkdir -p "${ui_dest}"
    if [[ -d "${ui_cache_dir}" ]]; then
      cp -Rp "${ui_cache_dir}/." "${ui_dest}/"
    elif [[ -d "${ui_src}/dist" ]]; then
      cp -Rp "${ui_src}/dist/." "${ui_dest}/"
    else
      echo "Warning: no dist found for UI module '${module}'"
    fi
  done

  local twin_studio_dest="${staging_dir}/harns-twin-studio/front"
  mkdir -p "${twin_studio_dest}"
  if [[ -d "${ui_cache}/harns-twin-studio" ]]; then
    cp -Rp "${ui_cache}/harns-twin-studio/." "${twin_studio_dest}/"
  elif [[ -d "${HARNSGATEWAY_ROOT}/ui/twin/apps/studio/dist" ]]; then
    cp -Rp "${HARNSGATEWAY_ROOT}/ui/twin/apps/studio/dist/." "${twin_studio_dest}/"
  else
    echo "Warning: no dist found for harns-twin-studio"
  fi

  local twin_rt_dest="${staging_dir}/harns-twin-runtime/front"
  mkdir -p "${twin_rt_dest}"
  if [[ -d "${ui_cache}/harns-twin-runtime" ]]; then
    cp -Rp "${ui_cache}/harns-twin-runtime/." "${twin_rt_dest}/"
  elif [[ -d "${HARNSGATEWAY_ROOT}/ui/twin/apps/runtime/dist" ]]; then
    cp -Rp "${HARNSGATEWAY_ROOT}/ui/twin/apps/runtime/dist/." "${twin_rt_dest}/"
  else
    echo "Warning: no dist found for harns-twin-runtime"
  fi
}

build_ui

# Build every platform in one build.sh invocation so version metadata and
# build timestamps are identical across the release artifacts.
export HARNSGATEWAY_BUILD_PLATFORMS="${platforms[*]}"
export GOFLAGS="${GOFLAGS:-} -trimpath -buildvcs=false"
"${HARNSGATEWAY_ROOT}/hack/make-rules/build.sh" "$@"

harnsgateway::version::get_version_vars
version="${HARNSGATEWAY_GIT_VERSION:-}"
if [[ -z "${version}" ]]; then
  version="$(git --work-tree "${HARNSGATEWAY_ROOT}" rev-parse --short HEAD 2>/dev/null || echo dev)"
fi

archive_names=()
for platform in "${platforms[@]}"; do
  target_os="${platform%%/*}"
  target_arch="${platform##*/}"
  bin_dir="${HARNSGATEWAY_OUTPUT_BINPATH}/${platform}"
  platform_name="${platform//\//_}"
  staging_root="${release_dir}/${platform_name}"
  staging_dir="${staging_root}/${PACKAGE_NAME}"

  echo "Packaging ${PACKAGE_NAME} for ${platform}"
  mkdir -p "${staging_dir}" "${staging_dir}/ui"

  for module in "${GO_MODULES[@]}"; do
    log_dir="log"
    if [[ "${module}" == "gateway" || "${module}" == "harns-twin-studio" || "${module}" == "harns-twin-runtime" ]]; then
      log_dir="logs"
    fi
    mkdir -p "${staging_dir}/${module}/bin" "${staging_dir}/${module}/etc" "${staging_dir}/${module}/${log_dir}"
    bin_name="${module}"
    if [[ "${target_os}" == "windows" ]]; then
      bin_name="${bin_name}.exe"
    fi
    if [[ -f "${bin_dir}/${bin_name}" ]]; then
      cp -p "${bin_dir}/${bin_name}" "${staging_dir}/${module}/bin/"
    else
      echo "Warning: binary '${bin_name}' not found in ${bin_dir}"
    fi
    if [[ -d "${HARNSGATEWAY_ROOT}/etc/${module}" ]]; then
      cp -Rp "${HARNSGATEWAY_ROOT}/etc/${module}/." "${staging_dir}/${module}/etc/"
      if [[ "${module}" == "gateway" && -f "${HARNSGATEWAY_ROOT}/etc/gateway/config.package.yaml" ]]; then
        cp -p "${HARNSGATEWAY_ROOT}/etc/gateway/config.package.yaml" "${staging_dir}/gateway/etc/config.yaml"
        rm -f "${staging_dir}/gateway/etc/config.package.yaml"
        mkdir -p "${staging_dir}/gateway/data" "${staging_dir}/gateway/ui"
        cp -p "${HARNSGATEWAY_ROOT}/hack/install-gateway.sh" "${staging_dir}/gateway/install.sh"
        chmod +x "${staging_dir}/gateway/install.sh"
        if [[ -f "${HARNSGATEWAY_ROOT}/keys/api-token/api-token-public.pem" ]]; then
          cp -p "${HARNSGATEWAY_ROOT}/keys/api-token/api-token-public.pem" "${staging_dir}/gateway/etc/api-public.pem"
        else
          echo "Warning: API token public key not found at keys/api-token/api-token-public.pem"
        fi
      fi
      if [[ "${module}" == "harns-twin-studio" && -f "${HARNSGATEWAY_ROOT}/etc/harns-twin-studio/config.package.yaml" ]]; then
        cp -p "${HARNSGATEWAY_ROOT}/etc/harns-twin-studio/config.package.yaml" "${staging_dir}/harns-twin-studio/etc/config.yaml"
        rm -f "${staging_dir}/harns-twin-studio/etc/config.package.yaml"
        mkdir -p "${staging_dir}/harns-twin-studio/data" "${staging_dir}/harns-twin-studio/file" "${staging_dir}/harns-twin-studio/front" "${staging_dir}/harns-twin-studio/logs"
      fi
      if [[ "${module}" == "harns-twin-runtime" && -f "${HARNSGATEWAY_ROOT}/etc/harns-twin-runtime/config.package.yaml" ]]; then
        cp -p "${HARNSGATEWAY_ROOT}/etc/harns-twin-runtime/config.package.yaml" "${staging_dir}/harns-twin-runtime/etc/config.yaml"
        rm -f "${staging_dir}/harns-twin-runtime/etc/config.package.yaml"
        mkdir -p "${staging_dir}/harns-twin-runtime/data" "${staging_dir}/harns-twin-runtime/file" "${staging_dir}/harns-twin-runtime/front" "${staging_dir}/harns-twin-runtime/logs"
        cp -p "${HARNSGATEWAY_ROOT}/hack/install-harns-twin-runtime.sh" "${staging_dir}/harns-twin-runtime/install.sh"
        chmod +x "${staging_dir}/harns-twin-runtime/install.sh"
        if [[ -f "${HARNSGATEWAY_ROOT}/etc/runtime-public.pem" ]]; then
          cp -p "${HARNSGATEWAY_ROOT}/etc/runtime-public.pem" "${staging_dir}/harns-twin-runtime/etc/runtime-public.pem"
        else
          echo "Warning: runtime public key not found at etc/runtime-public.pem"
        fi
      fi
    fi
  done

  copy_plugins "${staging_dir}"
  copy_ui "${staging_dir}"

  archive_name="${PACKAGE_NAME}-${version}-${platform_name}.zip"
  archive="${release_dir}/${archive_name}"
  rm -f "${archive}"
  (
    cd "${staging_root}"
    zip -qr "${archive}" "${PACKAGE_NAME}"
  )
  archive_names+=("${archive}")
  echo "Packaged: ${archive}"
done

echo
echo "Release artifacts:"
for archive in "${archive_names[@]}"; do
  echo "  ${archive}"
done
