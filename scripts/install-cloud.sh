set -eu
unset NAMESPACE_SKYDIVE_TOKEN_JSON
repo=https://github.com/kedarthakkar/namespace-skydive.git
revision=97aa260f5dbe3fcb44b4c420bb19a1c472cb3570
skill="$HOME/.agents/skills/namespace-skydive"
if [ -e "$skill" ] || [ -L "$skill" ]; then
  if [ -L "$skill" ] || [ ! -d "$skill/.git" ]; then
    echo "Refusing to change a linked or non-Git skill directory." >&2
    exit 1
  fi
  cd "$skill"
  case "$(git remote get-url origin)" in
    "$repo"|/workspace/namespace-skydive) ;;
    *) echo "Unexpected skill origin. Left untouched." >&2; exit 1 ;;
  esac
  changes=$(git status --porcelain)
  if [ -n "$changes" ]; then
    echo "Local changes in the installed skill. Left untouched." >&2
    exit 1
  fi
  if ! git cat-file -e "$revision^{commit}" 2>/dev/null; then
    git fetch --no-tags "$repo" "$revision"
  fi
else
  git clone --no-checkout "$repo" "$skill"
  cd "$skill"
fi
git checkout --no-overwrite-ignore --detach "$revision"
test "$(git rev-parse HEAD)" = "$revision"
npm ci --ignore-scripts --no-audit --no-fund
bash scripts/setup.sh prepare
