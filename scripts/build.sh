#!/bin/bash
#
# build.sh
# --------
# Purpose:      Build the frontend and the server bundle, stamping the commit
#               and build time into both, so a running instance (and the
#               footer of any open page) can say exactly what it is.
#
#               Before this the app reported a hard-coded "0.1.0" for every
#               deploy ever made, which answered nothing. Verifying what was
#               live meant comparing an md5 of dist/server.cjs by hand.
#
# Usage:        ./scripts/build.sh
#               npm run build
#
# The values are injected at bundle time rather than read from the environment
# at runtime, so the artifact is self-describing: whatever host it lands on, it
# reports the commit it was built from.
#
# Exit codes:
#   0  dist/ built and stamped.
#   1  a build step failed.

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
cd "$PROJECT_ROOT"

# CI checks out a detached HEAD, where `git rev-parse` still works; GITHUB_SHA is
# the fallback for shallow or export-based checkouts with no git dir at all.
sha="$(git rev-parse --short HEAD 2>/dev/null || true)"
if [[ -z "$sha" && -n "${GITHUB_SHA:-}" ]]; then
    sha="${GITHUB_SHA:0:7}"
fi
sha="${sha:-unknown}"

# A local build with uncommitted work is not the commit it claims to be, and
# that difference matters exactly when you are debugging what is running.
if git diff --quiet HEAD 2>/dev/null; then
    :
else
    sha="${sha}-dirty"
fi

built_at="$(date -u +%Y-%m-%dT%H:%M:%SZ)"

echo "==> Building ${sha} at ${built_at}"

BUILD_SHA="$sha" BUILD_TIME="$built_at" npx vite build

# O Express vai dentro do pacote: o servidor de produção não instala dependências.
# O Vite fica de fora porque só o modo de desenvolvimento o importa.
npx esbuild server.ts \
    --bundle \
    --platform=node \
    --format=cjs \
    --external:vite \
    --sourcemap \
    --define:__BUILD_SHA__="\"${sha}\"" \
    --define:__BUILD_TIME__="\"${built_at}\"" \
    --outfile=dist/server.cjs

# O que desenha as imagens de compartilhamento: o programa e as fontes de imagem-store.ts.
mkdir -p dist/imagem
cp node_modules/@resvg/resvg-wasm/index_bg.wasm \
    node_modules/@fontsource/anton/files/anton-latin-400-normal.woff2 \
    node_modules/@fontsource/archivo-narrow/files/archivo-narrow-latin-{400,700}-normal.woff2 \
    dist/imagem/

npx esbuild lancar.ts --bundle --platform=node --format=cjs --outfile=dist/lancar.cjs

echo "Built dist/server.cjs (${sha})"
