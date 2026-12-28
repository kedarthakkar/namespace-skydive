#!/usr/bin/env bash
# Prepare this Linux operator without starting or creating any Mac.
set -euo pipefail
umask 077
cd "$(dirname "$0")/.."
case "${1:-existing}" in
  existing|inventory) mode=${1:-existing} ;;
  *) echo "Usage: bash scripts/setup.sh [existing|inventory] [--wait]" >&2; exit 2 ;;
esac
case "${2:-}" in
  '') login_mode=--start ;;
  --wait) login_mode=--wait ;;
  *) echo "Expected --start or --wait" >&2; exit 2 ;;
esac
export NODE_USE_ENV_PROXY=${NODE_USE_ENV_PROXY:-1}
export PATH="$PATH:$HOME/.local/bin"
node -e 'if (process.versions.node.split(".")[0] !== "24") throw Error("Use Node.js 24")'
if ! node --input-type=module -e 'import "@namespacelabs/sdk"; import "playwright-core"' 2>/dev/null || [ ! -f node_modules/@novnc/novnc/core/rfb.js ]; then
  npm ci --ignore-scripts --no-audit --no-fund
fi
if ! command -v devbox >/dev/null; then
  installer=$(mktemp)
  trap 'rm -f "$installer"' EXIT
  curl -fsSL --proto '=https' --proto-redir '=https' https://get.namespace.so/devbox/install.sh -o "$installer"
  bash "$installer" --version 0.0.216
fi
devbox auth check-login --help >/dev/null
if ! devbox auth check-login >/dev/null 2>&1; then
  node scripts/login.mjs "$login_mode" || {
    status=$?
    if [[ "$status" == 42 ]]; then
      echo "After sharing the link, run bash scripts/setup.sh $mode --wait"
      exit 42
    fi
    devbox auth check-login >/dev/null 2>&1 || exit "$status"
  }
  devbox auth check-login
fi
if [[ -z ${CHROMIUM:-} && ! -x /usr/bin/chromium ]]; then
  node node_modules/playwright-core/cli.js install chromium --no-shell
fi
node --input-type=module - <<'JS'
import { chromium } from 'playwright-core'
import { browserPath } from './scripts/viewer.mjs'
const browser = await chromium.launch({ executablePath: browserPath })
await browser.close()
JS
if [[ "$mode" == existing ]]; then
  node scripts/provision.mjs existing
else
  node scripts/provision.mjs
fi
node scripts/recovery.mjs
node scripts/session.mjs cost
