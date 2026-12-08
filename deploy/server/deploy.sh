#!/usr/bin/env bash
# bakki 发布入口，安装在服务器 /opt/bakki/bin/deploy.sh（root 所有，deploy 用户执行）。
#
# CI 的部署密钥在 authorized_keys 里被 command= 强制绑定到本脚本，因此该密钥
# 只能执行下面几个子命令，拿不到 shell：
#
#   head             输出服务器源码镜像（src.git）的最新提交，CI 据此只打包新增提交
#   deploy <sha>     从 stdin 读取增量 git bundle 并入 src.git，导出 <sha> 源码，
#                    在本机构建镜像、上线、健康检查；失败自动回滚到上一版本
#   rollback [sha]   回滚到指定版本（默认上一个版本）
#   status           当前版本、可回滚版本、容器状态
#
# 为什么这样设计：GitHub runner → 北京的跨境 SSH 实测只有 10–15KB/s。
#   - 不传镜像（29MB 要 45 分钟），而是传源码、在本机用国内镜像源构建（构建缓存常驻）
#   - 不传整个仓库，只传服务器还没有的提交：改错别字几 KB，新文章只传一次它的配图
#
# 手动执行：bakki status（bootstrap 安装的别名，等价于 sudo -u deploy /opt/bakki/bin/deploy.sh status）
set -euo pipefail

APP_DIR=/opt/bakki
SRC_REPO=$APP_DIR/src.git
KEEP_RELEASES=5
# 构建用国内源（可在 .env 中覆盖）
DEFAULT_GOPROXY=https://goproxy.cn,direct
DEFAULT_NPM_REGISTRY=https://registry.npmmirror.com/
cd "$APP_DIR"

log() { printf '[deploy] %s\n' "$*" >&2; }
die() { log "ERROR: $*"; exit 1; }

# 经 SSH forced command 调用时，客户端请求的命令在 SSH_ORIGINAL_COMMAND 里。
# 只做空白切分，不做任何 shell 展开。
read -r -a ARGS <<< "${SSH_ORIGINAL_COMMAND:-$*}"
CMD=${ARGS[0]:-}
ARG=${ARGS[1]:-}

valid_sha() { [[ $1 =~ ^[0-9a-f]{7,40}$ ]]; }

# 同一时刻只允许一个发布/回滚
take_lock() {
  exec 9> "$APP_DIR/.deploy.lock"
  flock -w 900 9 || die "another deploy is still running"
}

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
  docker builder prune -f --filter until=168h > /dev/null # 一周未用的构建缓存
}

cmd_deploy() {
  valid_sha "$ARG" || die "usage: deploy <git-sha>"
  local tag=$ARG prev
  prev=$(env_get TAG)
  TMP_DIR=$(mktemp -d)
  trap 'rm -rf "$TMP_DIR"' EXIT
  local tmp=$TMP_DIR

  # stdin：增量 bundle（HEAD ^<head>）；若服务器已有该提交（重新发布），CI 发送空输入
  cat > "$tmp/release.bundle"
  if [[ -s $tmp/release.bundle ]]; then
    log "received $(du -h "$tmp/release.bundle" | cut -f1) of new commits"
    git -C "$SRC_REPO" bundle verify -q "$tmp/release.bundle" > /dev/null || die "bundle prerequisites missing"
    git -C "$SRC_REPO" fetch -q "$tmp/release.bundle" "+HEAD:refs/heads/main"
  fi
  git -C "$SRC_REPO" rev-parse -q --verify "$tag^{commit}" > /dev/null || die "commit $tag not found in $SRC_REPO"
  mkdir "$tmp/src"
  git -C "$SRC_REPO" archive "$tag" | tar -x -C "$tmp/src"
  tmp=$tmp/src

  local goproxy npm_registry
  goproxy=$(env_get BUILD_GOPROXY)
  npm_registry=$(env_get BUILD_NPM_REGISTRY)
  log "building bakki-api:$tag"
  docker build --progress=plain -t "bakki-api:$tag" \
    --build-arg VERSION="$tag" --build-arg GOPROXY="${goproxy:-$DEFAULT_GOPROXY}" "$tmp/api" >&2
  log "building bakki-web:$tag"
  docker build --progress=plain -t "bakki-web:$tag" \
    --build-arg NPM_REGISTRY="${npm_registry:-$DEFAULT_NPM_REGISTRY}" "$tmp/web" >&2

  mkdir -p "releases/$tag"
  install -m 644 "$tmp/deploy/docker-compose.yml" "releases/$tag/docker-compose.yml"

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
  head) git -C "$SRC_REPO" rev-parse -q --verify refs/heads/main || true ;;
  deploy) take_lock && cmd_deploy ;;
  rollback) take_lock && cmd_rollback ;;
  status) cmd_status ;;
  *) die "usage: head | deploy <sha> | rollback [sha] | status" ;;
esac
