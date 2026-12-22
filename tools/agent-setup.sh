#!/usr/bin/env bash
# Installs what an agent needs in a fresh Linux sandbox. Usage: agent-setup.sh play | blender
set -euo pipefail
cd "$(dirname "$0")/.."
sudo=; [ "$(id -u)" = 0 ] || sudo=sudo
need() { local miss=(); for p in "$@"; do dpkg -s "$p" >/dev/null 2>&1 || miss+=("$p"); done
  [ ${#miss[@]} = 0 ] || { $sudo apt-get update -qq; $sudo env DEBIAN_FRONTEND=noninteractive apt-get install -y -qq "${miss[@]}" >/dev/null; }; }
[ -d node_modules ] || npm ci
case "${1:-}" in
  play)
    need libegl1 libgl1-mesa-dri libgles2 ffmpeg fonts-noto-cjk
    # Kept outside the repo so the game itself does not depend on a browser.
    mkdir -p "$HOME/.playtest"; cd "$HOME/.playtest"
    [ -d node_modules/playwright ] || { echo '{"name":"playtest","private":true}' > package.json; npm install --silent playwright; }
    npx playwright install --with-deps chromium ;;
  blender) need blender python3-numpy; blender --version | head -1 ;;
  *) echo "usage: $0 play|blender" >&2; exit 2 ;;
esac
