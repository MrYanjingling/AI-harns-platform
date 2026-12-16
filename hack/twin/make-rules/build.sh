#!/usr/bin/env bash
set -o errexit
set -o nounset
set -o pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd -P)"
OUT_DIR="${OUT_DIR:-_output}"
BIN_DIR="${OUTPUT_BIN_DIR:-${ROOT}/${OUT_DIR}/bin}"
BIN_NAME="${BIN_NAME:-harns-twin}"
WHAT="${1:-./cmd}"
GOLDFLAGS="${GOLDFLAGS:--s -w}"

GOOS="${GOOS:-$(go env GOHOSTOS)}"
GOARCH="${GOARCH:-$(go env GOHOSTARCH)}"
CGO_ENABLED="${CGO_ENABLED:-0}"

OUTPUT="${BIN_DIR}/${BIN_NAME}"
if [[ "${GOOS}" == "windows" && "${OUTPUT}" != *.exe ]]; then
  OUTPUT="${OUTPUT}.exe"
fi

mkdir -p "${BIN_DIR}"
echo "Building ${WHAT} for ${GOOS}/${GOARCH} -> ${OUTPUT} ..."
cd "${ROOT}"
CGO_ENABLED="${CGO_ENABLED}" GOOS="${GOOS}" GOARCH="${GOARCH}" \
  go build -trimpath -ldflags="${GOLDFLAGS}" -o "${OUTPUT}" "${WHAT}"
echo "Built ${OUTPUT} successfully."
