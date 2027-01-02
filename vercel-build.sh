#!/bin/sh
# Builds the game with ORC BLOOD inside Vercel's Linux x86-64 build container.
# Blood refuses a cache inside the checkout, so the live toolchain lives in /tmp,
# and is copied in and out of .vercel/cache (which Vercel restores between builds).
set -eu

ORC_COMMIT=2d86ae292deafc0991ae6732c1bdc34f3b495525   # ORC BLOOD 0.12.0, matches engine/sums.json
LIVE=/tmp/orc-home
STORE="$PWD/.vercel/cache/orc-home"
CLI=.vercel/cache/orc-blood
export ORC_HOME="$LIVE"

# restore the cached toolchain (~1 GB) if an earlier build left one
if [ -d "$STORE/blood-0.0.26" ] || [ -d "$STORE" ]; then
  mkdir -p "$LIVE" && cp -a "$STORE"/. "$LIVE"/ 2>/dev/null || true
fi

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

# keep the fetched toolchain for the next build; drop Blood's compile cache (big, little use)
rm -rf "$LIVE/cache"
mkdir -p "$STORE" && cp -a "$LIVE"/. "$STORE"/
