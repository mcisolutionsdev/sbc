#!/bin/bash
# Cài lần đầu, sau khi đã chạy deploy/update.sh. Chạy lại nhiều lần được, bước nào xong rồi thì bỏ qua.
# Cách dùng: bash deploy/setup.sh ten-mien-cua-web 3200
# Có thể chép .env đã điền sẵn từ máy cá nhân lên thành .env.moi để khỏi gõ lại mật khẩu mail và khoá Turnstile.
[ -s ~/.nvm/nvm.sh ] && . ~/.nvm/nvm.sh
set -euo pipefail
cd "$(dirname "$0")/.."
DOMAIN=${1:?Thiếu tên miền}
PORT=${2:-3200}
umask 077
trap 'echo; echo "DỪNG LẠI Ở DÒNG $LINENO. Các bước đã xong vẫn giữ nguyên, sửa rồi chạy lại được."' ERR

has() { grep -qE "^$1=.*[^\"'=]" .env 2> /dev/null; }
save() { printf '%s' "$2" | node deploy/set-env.mjs "$1"; }
ask_secret() {
  has "$1" && return
  local value
  read -rsp "$2 (dán vào, màn hình không hiện, Enter để bỏ qua): " value
  echo
  if [ -n "$value" ]; then save "$1" "$value"; fi
}

if [ -e .env.moi ]; then
  # Bỏ những dòng chỉ đúng với máy cá nhân.
  [ -e .env ] || tr -d '\r' < .env.moi | grep -vE '^(DATABASE_URL|SITE_URL|UPLOAD_DIR)=' > .env
  rm .env.moi
fi

# --no-defaults: cấu hình chung của máy chủ có thể bắt đọc tệp khoá mà tài khoản này không được phép đọc.
sql_as_root() {
  mysql --no-defaults -uroot -p <<< "$1" && return
  echo "Chưa vào được bằng mật khẩu root. Thử qua sudo, gõ mật khẩu máy chủ nếu được hỏi."
  sudo mysql --no-defaults -uroot <<< "$1"
}

echo "== 1/5 Database"
if ! has DATABASE_URL; then
  password=$(openssl rand -hex 24)
  # Không dùng IF NOT EXISTS: trùng tên với database của web khác thì phải dừng, không được ghi vào.
  echo "Gõ mật khẩu root của MySQL ở dòng dưới."
  sql_as_root "
CREATE DATABASE sbc CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'sbc'@'localhost' IDENTIFIED BY '$password';
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, DROP, INDEX, REFERENCES ON sbc.* TO 'sbc'@'localhost';"
  save DATABASE_URL "mysql://sbc:$password@127.0.0.1:3306/sbc?sslaccept=accept_invalid_certs"
fi

echo "== 2/5 Khoá bí mật"
ask_secret SMTP_PASSWORD "Mật khẩu hộp thư gửi mail"
ask_secret TURNSTILE_SECRET_KEY "Secret key của Turnstile"
has IP_HASH_SECRET || save IP_HASH_SECRET "$(openssl rand -hex 32)"
has SITE_URL || save SITE_URL "https://$DOMAIN"
if ! has UPLOAD_DIR; then
  mkdir -p ~/sbc-data/uploads
  save UPLOAD_DIR "$HOME/sbc-data/uploads"
fi

echo "== 3/5 Tạo bảng và chạy web"
npm run -s db:deploy
npm run -s db:seed
if pm2 describe sbc > /dev/null 2>&1; then
  pm2 restart sbc > /dev/null
else
  pm2 start node_modules/next/dist/bin/next --name sbc --interpreter "$(command -v node)" --max-memory-restart 700M -- start -H 127.0.0.1 -p "$PORT" > /dev/null
fi
curl -fsS -o /dev/null --retry 15 --retry-delay 1 --retry-connrefused "http://127.0.0.1:$PORT/"
pm2 save > /dev/null

echo "== 4/5 Tên miền và HTTPS (gõ mật khẩu máy chủ nếu được hỏi)"
site=/etc/nginx/sites-available/$DOMAIN
if [ ! -e "$site" ]; then
  sed "s/__DOMAIN__/$DOMAIN/; s/__PORT__/$PORT/" deploy/nginx.conf | sudo tee "$site" > /dev/null
  sudo chmod 644 "$site"
fi
sudo ln -sfn "$site" "/etc/nginx/sites-enabled/$DOMAIN"
# Cấu hình sai thì gỡ ra ngay, để lần nạp lại sau không kéo sập các web khác.
if ! sudo nginx -t; then
  sudo rm "/etc/nginx/sites-enabled/$DOMAIN"
  false
fi
sudo systemctl reload nginx
sudo certbot --nginx -n --redirect -d "$DOMAIN"

echo "== 5/5 Tài khoản quản trị"
read -rp "Tạo tài khoản quản trị bây giờ? Enter = có, k = bỏ qua: " answer
if [ "$answer" != k ]; then until npm run -s admin:create; do echo "Nhập lại nhé."; done; fi

echo
echo "XONG. Web: https://$DOMAIN"
