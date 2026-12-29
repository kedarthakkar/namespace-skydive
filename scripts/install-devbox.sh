#!/usr/bin/env bash
# Linux operator only. The remote Mac's CPU is unrelated to this download.
set -euo pipefail
unset NAMESPACE_SKYDIVE_TOKEN_JSON
umask 077
bin="$HOME/.local/bin"
export PATH="$PATH:$bin"
if command -v devbox >/dev/null; then exit 0; fi

# Check both Linux tarballs against Namespace's VersionsService and the release
# checksums when updating. Do not fetch or execute the online installer at runtime.
version=0.0.216
case "$(uname -s)-$(uname -m)" in
  Linux-x86_64|Linux-amd64)
    arch=amd64
    sha=c34d23f406dd6f8d5deb90b765196186d49f5ef00606b5a07f7d5bfe8f322704 ;;
  Linux-aarch64|Linux-arm64)
    arch=arm64
    sha=4735dcfc27c98da8db7c57a28e2b52eab7355c4d9fbf8f308a55fc0db893536f ;;
  *) echo "Devbox setup requires a Linux x86_64 or arm64 operator." >&2; exit 1 ;;
esac
for tool in curl sha256sum tar gzip; do
  command -v "$tool" >/dev/null || { echo "Devbox setup requires $tool." >&2; exit 1; }
done

mkdir -p "$bin"
work=$(mktemp -d "$bin/.devbox.XXXXXXXX")
trap 'rm -rf -- "$work"' EXIT
cd "$work"
asset="devbox_${version}_linux_${arch}.tar.gz"
url="https://github.com/namespacelabs/devbox/releases/download/v$version/$asset"
rc=0
# A rejected CONNECT can leave the previous redirect's HTTP status in http_code.
# Never print curl stderr or the signed redirect URL.
info=$(curl -q -fsL --proto '=https' --proto-redir '=https' --max-redirs 4 \
  --connect-timeout 15 --max-time 120 --retry 2 --retry-delay 1 \
  -o archive.tgz -w '%{http_code} %{http_connect} %{url_effective}' "$url" 2>/dev/null) || rc=$?
read -r http connect effective <<< "$info"
if [[ $rc != 0 || $http != 200 ]]; then
  case "$effective" in
    https://github.com/*) host=github.com ;;
    https://release-assets.githubusercontent.com/*) host=release-assets.githubusercontent.com ;;
    *) host="download endpoint" ;;
  esac
  if [[ $connect =~ ^[45][0-9][0-9]$ ]]; then
    reason="proxy CONNECT HTTP $connect"
  elif [[ $http =~ ^[45][0-9][0-9]$ ]]; then
    reason="HTTP $http"
  else
    reason="transfer failed"
  fi
  echo "Devbox v$version download failed at $host ($reason, curl $rc)." >&2
  echo "Check HTTPS access to github.com and release-assets.githubusercontent.com." >&2
  exit 1
fi
if ! printf '%s  archive.tgz\n' "$sha" | sha256sum --check --status; then
  echo "Devbox v$version linux-$arch SHA-256 mismatch. Nothing installed." >&2
  exit 1
fi
tar -xOzf archive.tgz devbox > devbox
chmod 755 devbox
# Publish only a complete, verified binary. Never replace another installation.
ln -T devbox "$bin/devbox"
echo "Installed Namespace Devbox v$version for linux-$arch (SHA-256 verified)."
