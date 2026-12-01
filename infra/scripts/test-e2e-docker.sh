#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"

command -v docker >/dev/null 2>&1 || { printf 'Required command not found: docker\n' >&2; exit 4; }
command -v node >/dev/null 2>&1 || { printf 'Required command not found: node\n' >&2; exit 4; }

cd "$ROOT"
PLAYWRIGHT_VERSION="$(node -p "require('./node_modules/@playwright/test/package.json').version")"
IMAGE="mcr.microsoft.com/playwright:v${PLAYWRIGHT_VERSION}-noble"

printf 'Running the browser suite in %s\n' "$IMAGE"
docker run --rm --init --ipc=host --volume "$ROOT:/source:ro" "$IMAGE" bash -euo pipefail -c 'mkdir /work && tar -C /source --exclude=./.git --exclude=./node_modules --exclude=./dist --exclude=./.astro --exclude=./test-results --exclude=./playwright-report -cf - . | tar -C /work -xf - && cd /work && npm ci && npm run build && npm run test:e2e'
