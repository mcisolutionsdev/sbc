#!/bin/bash
# Sao lưu database, ảnh và video vào ~/sbc-data/backups/<ngày>, giữ 14 bản gần nhất.
# deploy/sbc-backup.timer chạy script này mỗi đêm. Cách khôi phục nằm trong README.
[ -s ~/.nvm/nvm.sh ] && . ~/.nvm/nvm.sh
set -euo pipefail
umask 077
cd "$(dirname "$0")/.."
KEEP=14
root=${BACKUP_DIR:-$HOME/sbc-data/backups}
mkdir -p "$root"

# Máy chủ dùng chung: thà bỏ một bản sao lưu còn hơn làm đầy ổ đĩa của các web khác.
free=$(df --output=avail -BG "$root" | tail -n 1 | tr -dc 0-9)
if [ "$free" -lt 5 ]; then
  echo "Ổ đĩa chỉ còn $free GB nên không sao lưu." >&2
  exit 1
fi

# Làm trong thư mục tạm, xong hết mới đổi tên, để không bao giờ có bản dở dang mang tên ngày.
partial=$root/.dang-lam
rm -rf "$partial"
mkdir "$partial"
config=$(mktemp)
trap 'rm -f "$config"' EXIT

# Mật khẩu đi qua tệp tạm chỉ tài khoản này đọc được, không nằm trên dòng lệnh.
node --env-file=.env -e '
  const u = new URL(process.env.DATABASE_URL);
  console.log(`[client]\nhost=${u.hostname}\nport=${u.port || 3306}\nuser=${decodeURIComponent(u.username)}\npassword="${decodeURIComponent(u.password)}"`);
' > "$config"
database=$(node --env-file=.env -p 'new URL(process.env.DATABASE_URL).pathname.slice(1)')
uploads=$(node --env-file=.env -p 'path.resolve(process.env.UPLOAD_DIR || "uploads")')

mysqldump --defaults-file="$config" --single-transaction --no-tablespaces --set-gtid-purged=OFF "$database" | gzip > "$partial/database.sql.gz"
gzip -dc "$partial/database.sql.gz" | tail -n 1 | grep -q "Dump completed"

# Tệp không đổi thì trỏ chung với bản trước, nên 14 bản không tốn chỗ gấp 14 lần.
previous=$(ls -1d "$root"/20??-??-?? 2> /dev/null | tail -n 1 || true)
mkdir -p "$uploads"
rsync -a --exclude '.tam-*' ${previous:+--link-dest="$previous/uploads"} "$uploads/" "$partial/uploads/"

today=$root/$(date +%F)
rm -rf "$today"
mv "$partial" "$today"
ls -1d "$root"/20??-??-?? | head -n "-$KEEP" | while read -r old; do rm -rf -- "$old"; done
echo "Đã sao lưu vào $today: database $(du -h "$today/database.sql.gz" | cut -f1), $(find "$today/uploads" -type f | wc -l) tệp ảnh và video."
