#!/usr/bin/env bash
set -o errexit
set -o nounset
set -o pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd -P)"
OUT_DIR="${OUT_DIR:-_output}"
PACKAGE_NAME="${PACKAGE_NAME:-AI-harns-twin}"
BIN_NAME="${BIN_NAME:-harns-twin}"
UI_BUILD="${UI_BUILD:-1}"
UI_APP_DIR="${ROOT}/ui/apps/studio"
UI_DIST_DIR="${UI_APP_DIR}/dist"
RELEASE_PLATFORMS="${RELEASE_PLATFORMS:-darwin/amd64 darwin/arm64 linux/amd64 linux/arm64 windows/amd64 windows/arm64}"

if ! command -v zip >/dev/null 2>&1; then
  echo "Error: zip is required for packaging" >&2
  exit 1
fi

if [[ "${UI_BUILD}" == "1" ]]; then
  if ! command -v pnpm >/dev/null 2>&1; then
    echo "Error: pnpm is required to build the frontend (set UI_BUILD=0 to reuse ui/apps/studio/dist)" >&2
    exit 1
  fi
  echo "Building frontend ..."
  (
    cd "${ROOT}/ui"
    pnpm install --frozen-lockfile
    pnpm --filter @twin-studio/studio build
  )
fi

if [[ ! -f "${UI_DIST_DIR}/index.html" ]]; then
  echo "Error: frontend build output not found at ${UI_DIST_DIR}" >&2
  exit 1
fi

version="$(git -C "${ROOT}" describe --tags --abbrev=0 2>/dev/null || true)"
if [[ -z "${version}" ]]; then
  version="v3.0.0"
fi

release_dir="${ROOT}/${OUT_DIR}/release"
archive_names=()

IFS=" " read -ra platforms <<< "${RELEASE_PLATFORMS}"
if [[ ${#platforms[@]} -eq 0 ]]; then
  echo "Error: RELEASE_PLATFORMS is empty" >&2
  exit 1
fi

for platform in "${platforms[@]}"; do
  target_os="${platform%%/*}"
  target_arch="${platform##*/}"
  if [[ "${target_os}" == "${platform}" || -z "${target_arch}" ]]; then
    echo "Error: invalid platform '${platform}', expected <os>/<arch>" >&2
    exit 1
  fi

  platform_name="${target_os}_${target_arch}"
  bin_dir="${ROOT}/${OUT_DIR}/bin/${platform_name}"

  echo "Building backend for ${target_os}/${target_arch} ..."
  GOOS="${target_os}" GOARCH="${target_arch}" CGO_ENABLED=0 OUT_DIR="${OUT_DIR}" \
    OUTPUT_BIN_DIR="${bin_dir}" BIN_NAME="${BIN_NAME}" \
    bash "${ROOT}/hack/make-rules/build.sh" ./cmd

  binary="${bin_dir}/${BIN_NAME}"
  if [[ "${target_os}" == "windows" ]]; then
    binary="${binary}.exe"
  fi

  staging_dir="${release_dir}/staging/${platform_name}/${PACKAGE_NAME}"
  rm -rf "${staging_dir}"
  mkdir -p "${staging_dir}/bin" "${staging_dir}/data" "${staging_dir}/file" "${staging_dir}/front" "${staging_dir}/logs"
  cp -p "${binary}" "${staging_dir}/bin/"
  cp -Rp "${UI_DIST_DIR}/." "${staging_dir}/front/"
  cp -p "${ROOT}/etc/config.yaml" "${staging_dir}/bin/config.yaml"

  archive_name="${PACKAGE_NAME}-${version}-${platform_name}.zip"
  archive="${release_dir}/${archive_name}"
  rm -f "${archive}"
  (
    cd "${staging_dir}"
    zip -qr "${archive}" bin data file front logs
  )
  archive_names+=("${archive}")
  echo "Packaged: ${archive}"
done

echo
echo "Release artifacts:"
for archive in "${archive_names[@]}"; do
  echo "  ${archive}"
done
