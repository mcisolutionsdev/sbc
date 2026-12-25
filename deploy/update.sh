#!/bin/bash
# Đưa bản mới nhất của nhánh main lên máy chủ. Cách dùng: bash deploy/update.sh
[ -s ~/.nvm/nvm.sh ] && . ~/.nvm/nvm.sh
set -euo pipefail
cd "$(dirname "$0")/.."

# Máy chủ dùng chung với web khác: build quá 2 GB thì chỉ mình nó bị dừng.
export XDG_RUNTIME_DIR="${XDG_RUNTIME_DIR:-/run/user/$(id -u)}"
limited() { systemd-run --user --scope --quiet -p MemoryHigh=1500M -p MemoryMax=2G nice -n 15 "$@"; }

git pull --ff-only
limited npm ci --no-audit --no-fund
limited npm run build
# Lần đầu chưa có web đang chạy: phần còn lại do deploy/setup.sh làm.
if pm2 describe sbc > /dev/null 2>&1; then
  npm run db:deploy
  pm2 restart sbc
fi
