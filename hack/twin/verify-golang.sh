#!/usr/bin/env bash
set -o errexit
set -o nounset
set -o pipefail

echo "go detail version: $(go version)"
goversion=$(go version | awk '{print $3}' | sed 's/go//g')
X=$(echo "$goversion" | awk -F '.' '{print $1}')
Y=$(echo "$goversion" | awk -F '.' '{print $2}')

if [ "$X" -lt 1 ] || { [ "$X" -eq 1 ] && [ "$Y" -lt 20 ]; }; then
  echo "go version must be >= 1.20, found $goversion"
  exit 1
fi
