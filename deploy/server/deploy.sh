#!/usr/bin/env bash
# bakki 发布入口，安装在服务器 /opt/bakki/bin/deploy.sh（root 所有，deploy 用户执行）。
#
# CI 的部署密钥在 authorized_keys 里被 command= 强制绑定到本脚本，因此该密钥
# 只能执行下面三个子命令，拿不到 shell：
#
#   deploy <sha>     从 stdin 读取发布包（tar：docker-compose.yml + images.tar.zst），
#                    加载镜像、上线、健康检查；失败自动回滚到上一版本
#   rollback [sha]   回滚到指定版本（默认上一个版本）
#   status           当前版本、可回滚版本、容器状态
#
# 手动执行：bakki status（bootstrap 安装的别名，等价于 sudo -u deploy /opt/bakki/bin/deploy.sh status）
set -euo pipefail

APP_DIR=/opt/bakki
KEEP_RELEASES=5
cd "$APP_DIR"

log() { printf '[deploy] %s\n' "$*" >&2; }
die() { log "ERROR: $*"; exit 1; }

# 经 SSH forced command 调用时，客户端请求的命令在 SSH_ORIGINAL_COMMAND 里。
# 只做空白切分，不做任何 shell 展开。
read -r -a ARGS <<< "${SSH_ORIGINAL_COMMAND:-$*}"
CMD=${ARGS[0]:-}
ARG=${ARGS[1]:-}

valid_sha() { [[ $1 =~ ^[0-9a-f]{7,40}$ ]]; }

env_get() { sed -n "s/^$1=//p" .env | tail -n 1; }
env_set() {
  if grep -q "^$1=" .env; then sed -i "s|^$1=.*|$1=$2|" .env; else printf '%s=%s\n' "$1" "$2" >> .env; fi
}

# 成功上线过的版本，新的在前、去重
releases_list() { [[ -f releases/history ]] && tac releases/history | awk '!seen[$0]++' || true; }

# 经 Caddy 请求 /api/readyz，验证 Caddy → API → PostgreSQL 整条链路
smoke_test() {
  local site first url
  local -a extra=()
  site=$(env_get SITE_ADDRESS)
  first=${site%%,*}
  first=${first// /}
  if [[ -z $first || $first == :* ]]; then
    url="http://127.0.0.1${first:-:80}/api/readyz"
  else
    url="https://${first}/api/readyz"
    extra=(--resolve "${first}:443:127.0.0.1")
  fi
  for _ in $(seq 1 20); do
    curl -fsS -m 3 "${extra[@]}" "$url" > /dev/null 2>&1 && return 0
    sleep 2
  done
  log "smoke test failed: $url"
  return 1
}

activate() {
  local tag=$1
  install -m 644 "releases/$tag/docker-compose.yml" docker-compose.yml
  env_set TAG "$tag"
  docker compose up -d --wait --wait-timeout 120 --remove-orphans && smoke_test
}

prune() {
  local keep sha
  keep=$(releases_list | head -n "$KEEP_RELEASES")
  for dir in releases/*/; do
    [[ -d $dir ]] || continue
    sha=$(basename "$dir")
    grep -qx "$sha" <<< "$keep" && continue
    rm -rf "$dir"
    docker image rm "bakki-api:$sha" "bakki-web:$sha" > /dev/null 2>&1 || true
  done
  docker image prune -f > /dev/null
}

cmd_deploy() {
  valid_sha "$ARG" || die "usage: deploy <git-sha>"
  local tag=$ARG prev
  prev=$(env_get TAG)
  TMP_DIR=$(mktemp -d)
  trap 'rm -rf "$TMP_DIR"' EXIT
  local tmp=$TMP_DIR

  log "receiving release $tag"
  tar -xf - -C "$tmp" docker-compose.yml images.tar.zst
  zstd -dc "$tmp/images.tar.zst" | docker load -q >&2
  for img in bakki-api bakki-web; do
    docker image inspect "$img:$tag" > /dev/null 2>&1 || die "release does not contain $img:$tag"
  done
  mkdir -p "releases/$tag"
  install -m 644 "$tmp/docker-compose.yml" "releases/$tag/docker-compose.yml"

  if activate "$tag"; then
    echo "$tag" >> releases/history
    log "deployed $tag (previous: ${prev:-none})"
    prune
    return 0
  fi

  log "release $tag is unhealthy; recent logs:"
  docker compose logs --tail 40 >&2 || true
  if [[ -n $prev && -d releases/$prev ]]; then
    log "rolling back to $prev"
    activate "$prev" || log "rollback to $prev FAILED, manual intervention required"
  fi
  exit 1
}

cmd_rollback() {
  local cur target
  cur=$(env_get TAG)
  target=${ARG:-$(releases_list | grep -vx "$cur" | head -n 1 || true)}
  valid_sha "$target" && [[ -d releases/$target ]] || die "no such release: ${target:-<none>}"
  activate "$target" || die "rollback to $target failed"
  echo "$target" >> releases/history
  log "rolled back to $target (was ${cur:-none})"
}

cmd_status() {
  echo "current:  $(env_get TAG)"
  echo "site:     $(env_get SITE_ADDRESS)"
  echo "releases (newest first):"
  releases_list | head -n "$KEEP_RELEASES" | sed 's/^/  /'
  if [[ -f docker-compose.yml ]]; then
    docker compose ps --format 'table {{.Service}}\t{{.Image}}\t{{.Status}}'
  else
    echo "(not deployed yet)"
  fi
}

case "$CMD" in
  deploy) cmd_deploy ;;
  rollback) cmd_rollback ;;
  status) cmd_status ;;
  *) die "usage: deploy <sha> | rollback [sha] | status" ;;
esac
