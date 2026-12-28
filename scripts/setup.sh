#!/usr/bin/env bash
# Prepare this Linux operator without starting or creating any Mac.
set -euo pipefail
# Keep the personal value out of installers, npm, Chromium and other utilities.
export -n NAMESPACE_SKYDIVE_TOKEN_JSON
umask 077
cd "$(dirname "$0")/.."
case "${1:-existing}" in
  prepare|existing|inventory) mode=${1:-existing} ;;
  unattended) mode=existing; export NAMESPACE_SKYDIVE_UNATTENDED=1 ;;
  *) echo "Usage: bash scripts/setup.sh [prepare|existing|inventory|unattended] [--wait]" >&2; exit 2 ;;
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
if [[ "$mode" == prepare ]]; then
  : # Prepare packages in a clean environment, before any account is bound.
elif [[ -v NAMESPACE_SKYDIVE_TOKEN_JSON || ${NAMESPACE_SKYDIVE_UNATTENDED:-0} == 1 ]]; then
  if [[ "$mode" != existing || "$login_mode" == --wait ]]; then
    echo "Unattended setup supports only existing Macs without browser login." >&2
    exit 1
  fi
  # provision.mjs checks both the CLI login and authenticated SDK access.
  # No interactive fallback when the configured credential is unavailable.
  (export NAMESPACE_SKYDIVE_TOKEN_JSON; node scripts/provision.mjs existing) || {
    echo "Unattended preflight failed. Check private credentials, network and Mac inventory. No login attempted." >&2
    exit 1
  }
  node --input-type=module - <<'JS'
import {runBudget} from './scripts/policy.mjs'
try {
  const {cap, rate} = runBudget(process.env, 0)
  console.log('Unattended mode. Per-run compute limit in cents', cap, 'Rate in cents/minute', rate)
} catch {
  console.error('Set NAMESPACE_SKYDIVE_LIMIT_CENTS and NAMESPACE_SKYDIVE_RATE_CENTS to positive integers allowing time for shutdown.')
  process.exitCode = 1
}
JS
  mode=checked
elif ! devbox auth check-login >/dev/null 2>&1; then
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
if [[ "$mode" == prepare ]]; then
  echo "Dependencies ready. No Namespace login or Mac access attempted."
  exit 0
elif [[ "$mode" == existing ]]; then
  node scripts/provision.mjs existing
elif [[ "$mode" == inventory ]]; then
  node scripts/provision.mjs
fi
node scripts/recovery.mjs
node scripts/session.mjs cost
