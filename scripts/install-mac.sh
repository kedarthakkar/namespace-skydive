#!/bin/bash
set -eu
sw_vers -productVersion
test "$(uname -m)" = arm64
test "$(sw_vers -productVersion | cut -d. -f1)" = 26
target="$HOME/workspaces/namespace-skydive"
# Reuse early installations without moving the signed app.
legacy="$HOME/workspaces/SkydiveTest"
if [ ! -e "$target/ChatGPT.app" ] && [ -e "$legacy/ChatGPT.app" ]; then
  target="$legacy"
fi
if [ "${1:-}" = --reopen ] && [ ! -e "$target/ChatGPT.app" ]; then
  echo "ChatGPT.app missing" >&2
  exit 1
fi
mkdir -p "$target"
cd "$target"
verify() {
  codesign -dv --verbose=4 "$1" 2>&1 | grep -E "^(Identifier|TeamIdentifier)="
  codesign --verify --deep --strict -R='anchor apple generic and identifier "com.openai.codex" and certificate leaf[subject.OU] = "2DC432GLL2"' "$1"
  spctl --assess --type execute "$1"
}
if [ -e ChatGPT.app ]; then
  verify ChatGPT.app
  open "$PWD/ChatGPT.app"
  echo verified
  exit 0
fi
tmp=$(mktemp -d)
trap 'hdiutil detach "$tmp/mount" >/dev/null 2>&1 || true; rm -f "$tmp/Codex.dmg"; rmdir "$tmp/mount" "$tmp" 2>/dev/null || true' EXIT
curl -fsSL --proto '=https' --proto-redir '=https' --max-time 300 https://persistent.oaistatic.com/codex-app-prod/Codex.dmg -o "$tmp/Codex.dmg"
hdiutil verify "$tmp/Codex.dmg"
hdiutil attach -readonly -nobrowse -mountpoint "$tmp/mount" "$tmp/Codex.dmg"
set -- "$tmp/mount/"*.app
test "$#" = 1
verify "$1"
ditto "$1" ChatGPT.app
verify ChatGPT.app
open "$PWD/ChatGPT.app"
echo verified
