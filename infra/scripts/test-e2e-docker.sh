#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"

command -v docker >/dev/null 2>&1 || { printf 'Required command not found: docker\n' >&2; exit 4; }
command -v node >/dev/null 2>&1 || { printf 'Required command not found: node\n' >&2; exit 4; }

PLAYWRIGHT_VERSION="$(node -p "require('$ROOT/node_modules/@playwright/test/package.json').version")"
IMAGE="mcr.microsoft.com/playwright:v${PLAYWRIGHT_VERSION}-noble"

printf 'Running the browser suite in %s\n' "$IMAGE"
docker run --rm --init --ipc=host --volume "$ROOT:/source:ro" "$IMAGE" bash -lc 'cp -a /source /work && cd /work && npm ci && npm run build && npm run test:e2e'
