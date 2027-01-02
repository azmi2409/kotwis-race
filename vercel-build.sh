#!/bin/sh
# Builds the game with ORC BLOOD inside Vercel's Linux x86-64 build container.
# The pinned toolchain (Blood, clang/wasm-ld, Playwright, headless Chrome, ~480 MB)
# and the orc CLI clone live in .vercel/cache, which Vercel restores between builds.
set -eu

ORC_COMMIT=2d86ae292deafc0991ae6732c1bdc34f3b495525   # ORC BLOOD 0.12.0, matches engine/sums.json
export ORC_HOME="$PWD/.vercel/cache/orc-home"
CLI=.vercel/cache/orc-blood

# headless Chrome's runtime libraries (Amazon Linux), needed by the render check
if command -v dnf >/dev/null 2>&1; then
  dnf install -y -q nss nspr atk at-spi2-atk at-spi2-core cups-libs libdrm libxkbcommon \
    libXcomposite libXdamage libXfixes libXrandr mesa-libgbm alsa-lib pango cairo >/dev/null 2>&1 || true
fi

if [ ! -f "$CLI/cli/orc.mjs" ]; then
  rm -rf "$CLI"
  git clone -q --depth 1 https://github.com/TheOrcDev/orc-blood "$CLI"
  (cd "$CLI" && git fetch -q --depth 1 origin "$ORC_COMMIT" && git checkout -q "$ORC_COMMIT")
fi

node "$CLI/cli/orc.mjs" doctor --install
node "$CLI/cli/orc.mjs" publish
