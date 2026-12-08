#!/usr/bin/env bash
# 服务器一次性初始化（幂等，可重复执行）。前提：已安装 Docker。
#
#   rsync -a deploy/server/ bakki:/tmp/bakki-server/
#   ssh bakki 'sudo bash /tmp/bakki-server/bootstrap.sh "<CI 部署公钥>"'
#
# 做的事：
#   1. 创建 deploy 用户（docker 组），作为发布身份
#   2. 建立 /opt/bakki 目录结构，安装 deploy.sh / backup.sh（root 所有，deploy 不可改），
#      初始化源码镜像 src.git
#   3. 首次生成 .env（随机数据库密码）
#   4. 把 CI 公钥写入 deploy 的 authorized_keys，并强制绑定到 deploy.sh
#   5. 安装每日备份的 cron
#   6. 安装运维别名 bakki / bakki-compose / bakki-backup
set -euo pipefail

PUBKEY=${1:?usage: bootstrap.sh "<ssh public key used by CI>"}
SRC=$(cd "$(dirname "$0")" && pwd)
APP_DIR=/opt/bakki

[[ $EUID -eq 0 ]] || { echo "must run as root" >&2; exit 1; }
command -v docker > /dev/null || { echo "docker is required" >&2; exit 1; }
command -v git > /dev/null || DEBIAN_FRONTEND=noninteractive apt-get install -y -q git

# 1. 发布用户（无密码，只能用密钥登录）
id deploy > /dev/null 2>&1 || useradd --create-home --shell /bin/bash deploy
usermod -aG docker deploy

# 2. 目录与脚本
install -d -o deploy -g deploy -m 750 "$APP_DIR" "$APP_DIR/releases" "$APP_DIR/backups"
install -d -o root -g root -m 755 "$APP_DIR/bin"
install -o root -g root -m 755 "$SRC/deploy.sh" "$APP_DIR/bin/deploy.sh"
install -o root -g root -m 755 "$SRC/backup.sh" "$APP_DIR/bin/backup.sh"
# 源码镜像：CI 每次只推送增量提交（git bundle），服务器据此导出源码构建
[[ -f $APP_DIR/src.git/HEAD ]] || sudo -u deploy git init -q --bare -b main "$APP_DIR/src.git"

# 3. 环境变量（仅首次生成，之后不覆盖）
if [[ ! -f $APP_DIR/.env ]]; then
  cat > "$APP_DIR/.env" << EOF
TAG=
SITE_ADDRESS=:80
POSTGRES_USER=bakki
POSTGRES_PASSWORD=$(openssl rand -hex 24)
POSTGRES_DB=bakki
EOF
  echo "generated $APP_DIR/.env"
fi
chown deploy:deploy "$APP_DIR/.env"
chmod 600 "$APP_DIR/.env"

# 4. CI 部署密钥：restrict 关闭转发/pty 等一切附加能力，command= 只允许运行 deploy.sh
install -d -o deploy -g deploy -m 700 /home/deploy/.ssh
printf 'command="%s",restrict %s\n' "$APP_DIR/bin/deploy.sh" "$PUBKEY" > /home/deploy/.ssh/authorized_keys
chown deploy:deploy /home/deploy/.ssh/authorized_keys
chmod 600 /home/deploy/.ssh/authorized_keys

# 5. 每日 04:15 备份数据库
cat > /etc/cron.d/bakki << EOF
15 4 * * * deploy $APP_DIR/bin/backup.sh >> $APP_DIR/backups/backup.log 2>&1
EOF
chmod 644 /etc/cron.d/bakki

# 6. 运维别名（/opt/bakki 只对 deploy 可见，日常操作统一以 deploy 身份执行）
cat > /etc/profile.d/bakki.sh << EOF
alias bakki='sudo -u deploy $APP_DIR/bin/deploy.sh'
alias bakki-compose='sudo -u deploy docker compose --project-directory $APP_DIR'
alias bakki-backup='sudo -u deploy $APP_DIR/bin/backup.sh'
EOF
chmod 644 /etc/profile.d/bakki.sh

echo "bootstrap done"
