#!/usr/bin/env bash
# 每日 PostgreSQL 备份，由 /etc/cron.d/bakki 以 deploy 用户调用，保留 14 天。
# 备份和数据在同一块云盘上：能防误删、坏迁移，防不了整机故障——异地备份见 README。
set -euo pipefail

APP_DIR=/opt/bakki
BACKUP_DIR=$APP_DIR/backups
KEEP_DAYS=14
cd "$APP_DIR"

user=$(sed -n 's/^POSTGRES_USER=//p' .env)
db=$(sed -n 's/^POSTGRES_DB=//p' .env)
out="$BACKUP_DIR/$db-$(date +%Y%m%d-%H%M%S).dump"

mkdir -p "$BACKUP_DIR"
docker compose exec -T db pg_dump -U "$user" -d "$db" --format=custom > "$out.partial"
mv "$out.partial" "$out"
find "$BACKUP_DIR" -name '*.dump' -mtime +"$KEEP_DAYS" -delete
echo "$(date -Is) backup ok: $out ($(du -h "$out" | cut -f1))"
