# 运维手册

## 1. 资源清单

| 资源 | 说明 |
|---|---|
| 服务器 | 腾讯云轻量应用服务器，北京，2 核 4G，69G 系统盘，Ubuntu 26.04 LTS。IP 见腾讯云控制台或 GitHub Secrets `DEPLOY_HOST` |
| 域名 | `bakki.art` 与 `www.bakki.art`，都解析到服务器；ICP 备案已通过；HTTPS 已启用（Let's Encrypt，Caddy 自动续期），HTTP 自动跳转到 HTTPS |
| 代码仓库 | `github.com/rh670892215/bakki`（公开） |
| CI Secrets | `DEPLOY_HOST`（服务器 IP）、`DEPLOY_SSH_KEY`（部署私钥）、`DEPLOY_KNOWN_HOSTS`（服务器 SSH 主机公钥） |
| 防火墙 | 腾讯云控制台 → 实例 → 防火墙：放行 TCP 22、TCP 80、TCP 443、UDP 443（HTTP/3） |

## 2. 登录服务器

| 方式 | 说明 |
|---|---|
| `ssh bakki` | 站主本机 `~/.ssh/config` 中配置的别名：`HostName <服务器IP>`、`User ubuntu`、`IdentityFile ~/.ssh/bakki_ed25519` |
| 腾讯云控制台 → 实例 → 登录（OrcaTerm） | **备用通道**：走腾讯云的 tat_agent，不经过 SSH。密钥丢失时用它登录 |

- 服务器已**禁止密码登录和 root 登录**（`/etc/ssh/sshd_config.d/00-hardening.conf`），只能用密钥。
- 给新电脑授权：在 OrcaTerm 中执行
  `sudo mkdir -p /home/ubuntu/.ssh && echo '<公钥>' | sudo tee -a /home/ubuntu/.ssh/authorized_keys && sudo chown -R ubuntu:ubuntu /home/ubuntu/.ssh && sudo chmod 700 /home/ubuntu/.ssh && sudo chmod 600 /home/ubuntu/.ssh/authorized_keys`

## 3. 服务器目录与身份

```
/opt/bakki/                 属于 deploy 用户（权限 750，ubuntu 用户无法直接读取）
├── .env                    密钥与配置（600），见 deploy/.env.example
├── docker-compose.yml      当前版本的编排文件（每次发布从仓库覆盖，不要手动修改）
├── src.git/                源码镜像（裸仓库），CI 只推送增量提交到这里
├── releases/<sha>/         各版本的编排文件；releases/history 记录上线历史
├── backups/                数据库备份（*.dump）与 backup.log
├── bin/                    deploy.sh、backup.sh（属于 root，deploy 用户不可修改）
└── .deploy.lock            发布锁
```

- `deploy` 用户：属于 docker 组；它的 `authorized_keys` 只有 CI 部署公钥，并用 `command="/opt/bakki/bin/deploy.sh",restrict` **强制绑定**：这把密钥只能执行 `head` / `deploy` / `rollback` / `status`，没有 shell、pty 和端口转发。
- `ubuntu` 用户：日常运维使用，有 sudo 权限。登录后可以用以下别名（定义在 `/etc/profile.d/bakki.sh`）：

| 别名 | 等价命令 | 用途 |
|---|---|---|
| `bakki <子命令>` | `sudo -u deploy /opt/bakki/bin/deploy.sh <子命令>` | 查看状态、回滚 |
| `bakki-compose <命令>` | `sudo -u deploy docker compose --project-directory /opt/bakki <命令>` | 任意 compose 操作 |
| `bakki-backup` | `sudo -u deploy /opt/bakki/bin/backup.sh` | 立即备份数据库 |

> 别名只在**交互式登录 shell** 中生效。在 `ssh bakki '...'` 这种非交互命令里，请直接写等价命令。

## 4. 发布

### 4.1 正常流程
`git push origin main` → GitHub Actions（`.github/workflows/ci-cd.yml`）：

1. `api`（vet、test）与 `web`（lint、build）两个任务并行；任一失败则不发布。
2. `deploy` 任务：用部署密钥执行 `head`，得到服务器源码镜像的最新提交；只把服务器还没有的提交打成 `git bundle` 增量包，经 SSH 发给 `deploy <sha>`。
3. 服务器 `deploy.sh`：把增量合入 `src.git` → 导出该提交的源码 → 用国内镜像源构建 `bakki-api:<sha>`、`bakki-web:<sha>` → `docker compose up -d --wait` → 经 Caddy 请求 `/api/readyz` 做冒烟测试。
4. 任一步失败：打印最近的日志，**自动回滚**到上一版本，CI 标记失败。
5. 成功：写入 `releases/history`；只保留最近 5 个版本的镜像；清理一周未用的构建缓存。

一次发布通常 1–2 分钟。发布任务超时为 20 分钟。

### 4.2 大批量内容发布（跨境传输慢）
GitHub runner 到北京的跨境 SSH 只有 10–15KB/s。如果一次新增的内容（主要是配图）超过 10MB，先从本地直接填充服务器（国内链路，几秒钟），再推送：

```bash
git commit ...                                                     # 先在本地提交
BASE=$(ssh bakki 'sudo -u deploy git -C /opt/bakki/src.git rev-parse main')
git bundle create /tmp/seed.bundle HEAD "^$BASE"
scp /tmp/seed.bundle bakki:/tmp/seed.bundle
ssh bakki 'sudo chown deploy /tmp/seed.bundle && sudo -u deploy git -C /opt/bakki/src.git fetch -q /tmp/seed.bundle "+HEAD:refs/heads/main" && sudo rm /tmp/seed.bundle'
git push origin main                                               # CI 发现服务器已有该提交，跨境传输 0 字节
```

### 4.3 修改服务器脚本后必须重新执行 bootstrap
CI **只会**更新 `docker-compose.yml`。`deploy/server/` 下的 `deploy.sh`、`backup.sh`、`bootstrap.sh` 是安装在 `/opt/bakki/bin/` 的副本，修改后需要手动同步（脚本是幂等的）：

```bash
rsync -a --delete deploy/server/ bakki:/tmp/bakki-server/
ssh bakki "sudo bash /tmp/bakki-server/bootstrap.sh '$(cat ~/.ssh/bakki_deploy_ed25519.pub)' && rm -rf /tmp/bakki-server"
```

（参数是 CI 部署**公钥**；bootstrap 会用它重写 deploy 用户的 `authorized_keys`。）

### 4.4 手动重新发布
GitHub 仓库 → Actions → CI/CD → Run workflow；或者执行 `gh workflow run ci-cd.yml`。

## 5. 日常运维

```bash
ssh bakki
bakki status                        # 当前版本、可回滚版本、容器状态
bakki rollback                      # 回滚到上一个版本
bakki rollback <sha>                # 回滚到指定版本（只能选 status 中列出的版本）
bakki-compose logs -f api           # 后端日志（JSON）；web 是 Caddy 访问日志，db 是 Postgres 日志
bakki-compose ps
bakki-compose restart api
docker stats --no-stream            # 资源占用
df -h /                             # 磁盘
```

- 容器日志已配置轮转（每个容器最多 3 个 10MB 文件，见 `/etc/docker/daemon.json`）。
- 回滚只切换镜像与编排文件，**不会回滚数据库**。如果新版本包含不兼容的迁移，需要另行处理。

## 6. 备份与恢复

### 6.1 自动备份
- `/etc/cron.d/bakki`：每天 04:15 以 deploy 用户执行 `backup.sh`，用 `pg_dump --format=custom` 备份到 `/opt/bakki/backups/bakki-YYYYMMDD-HHMMSS.dump`，保留 14 天。结果写入 `backups/backup.log`。
- 备份与数据在同一块云盘上：能防误操作和坏迁移，**防不了整机故障**。请在腾讯云控制台开启定期快照；后续可以加 COS 异地备份（见 backlog）。

### 6.2 恢复（已在服务器实测）
先把备份恢复到**临时数据库**中检查，确认无误后再决定是否覆盖线上库。以下脚本请上传成文件后执行（原因见第 9 节最后一条）：

```bash
#!/usr/bin/env bash
set -euo pipefail
DC="sudo -u deploy docker compose --project-directory /opt/bakki"
LATEST=$(sudo sh -c 'ls -t /opt/bakki/backups/*.dump | head -1')       # 通配符要在 sudo 内部展开
$DC exec -T db psql -U bakki -d postgres -qc "DROP DATABASE IF EXISTS restore_test" < /dev/null
$DC exec -T db psql -U bakki -d postgres -qc "CREATE DATABASE restore_test" < /dev/null
sudo cat "$LATEST" | $DC exec -T db pg_restore -U bakki -d restore_test --no-owner
$DC exec -T db psql -U bakki -d restore_test -c '\dt' < /dev/null     # 检查数据
$DC exec -T db psql -U bakki -d postgres -qc "DROP DATABASE restore_test" < /dev/null
```

**覆盖线上库**（会丢失备份时间点之后写入的数据）：

```bash
bakki-compose stop api
sudo cat /opt/bakki/backups/<文件>.dump | sudo -u deploy docker compose --project-directory /opt/bakki \
  exec -T db pg_restore -U bakki -d bakki --clean --if-exists --no-owner
bakki-compose start api && bakki status
```

## 7. 密钥与凭据

| 凭据 | 位置 | 轮换方法 |
|---|---|---|
| 站主登录密钥 | 站主本机 `~/.ssh/bakki_ed25519`；服务器 `/home/ubuntu/.ssh/authorized_keys` | 生成新密钥，按第 2 节授权，再从 `authorized_keys` 中删除旧公钥 |
| CI 部署密钥 | GitHub Secret `DEPLOY_SSH_KEY`；站主本机 `~/.ssh/bakki_deploy_ed25519`；服务器 deploy 用户的 `authorized_keys` | 见下文 |
| 数据库密码 | 服务器 `/opt/bakki/.env`（bootstrap 首次执行时随机生成） | 修改需要同时改数据库用户密码与 `.env`，一般不需要动 |
| 服务器主机公钥 | GitHub Secret `DEPLOY_KNOWN_HOSTS` | 服务器重建后更新 |

轮换 CI 部署密钥：

```bash
ssh-keygen -t ed25519 -f ~/.ssh/bakki_deploy_ed25519 -N "" -C "github-actions@bakki"   # 覆盖旧密钥
rsync -a --delete deploy/server/ bakki:/tmp/bakki-server/
ssh bakki "sudo bash /tmp/bakki-server/bootstrap.sh '$(cat ~/.ssh/bakki_deploy_ed25519.pub)'"
gh secret set DEPLOY_SSH_KEY < ~/.ssh/bakki_deploy_ed25519
```

更新主机公钥（先用控制台 OrcaTerm 执行 `ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub` 核对指纹）：

```bash
ssh-keyscan -t ed25519 <服务器IP> > /tmp/kh && ssh-keygen -lf /tmp/kh      # 两边指纹一致才继续
gh secret set DEPLOY_KNOWN_HOSTS < /tmp/kh && gh secret set DEPLOY_HOST --body "<服务器IP>"
```

## 8. 从零重建服务器

适用于换服务器或整机故障。约 30 分钟。

1. **购买实例**：腾讯云轻量应用服务器，Ubuntu 26.04 LTS（或更新的 LTS），配置 ≥ 2 核 2G。按第 1 节配置防火墙。
2. **授权登录**：在 OrcaTerm 中按第 2 节添加本机公钥；更新本机 `~/.ssh/config` 中 `Host bakki` 的 `HostName`。
3. **更新系统**：`sudo apt-get update && sudo apt-get -y full-upgrade`；如有 `/var/run/reboot-required`，执行 `sudo reboot`。
4. **安装 Docker**（服务器访问不了 download.docker.com，改用腾讯云内网镜像）：
   ```bash
   M=http://mirrors.tencentyun.com/docker-ce/linux/ubuntu
   sudo install -m 0755 -d /etc/apt/keyrings
   curl -fsSL $M/gpg | sudo gpg --dearmor --yes -o /etc/apt/keyrings/docker.gpg
   gpg --show-keys --with-fingerprint /etc/apt/keyrings/docker.gpg   # 必须是 9DC8 5822 9FC7 DD38 854A E2D8 8D81 803C 0EBF CD88
   printf "Types: deb\nURIs: %s\nSuites: %s\nComponents: stable\nArchitectures: amd64\nSigned-By: /etc/apt/keyrings/docker.gpg\n" \
     "$M" "$(. /etc/os-release && echo "$VERSION_CODENAME")" | sudo tee /etc/apt/sources.list.d/docker.sources
   sudo apt-get update && sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
   echo '{"registry-mirrors":["https://mirror.ccs.tencentyun.com"],"log-driver":"json-file","log-opts":{"max-size":"10m","max-file":"3"}}' \
     | sudo tee /etc/docker/daemon.json && sudo systemctl restart docker && sudo usermod -aG docker ubuntu
   ```
5. **SSH 加固**（先确认密钥登录正常）：
   ```bash
   printf 'PasswordAuthentication no\nKbdInteractiveAuthentication no\nPermitRootLogin no\n' | sudo tee /etc/ssh/sshd_config.d/00-hardening.conf
   sudo sshd -t && sudo systemctl reload ssh
   ```
6. **初始化**：按 4.3 节执行 bootstrap（创建 deploy 用户、目录、`.env`、源码镜像、备份定时任务、运维别名）。
7. **填充源码镜像**：
   ```bash
   git bundle create /tmp/full.bundle HEAD && scp /tmp/full.bundle bakki:/tmp/
   ssh bakki 'sudo chown deploy /tmp/full.bundle && sudo -u deploy git -C /opt/bakki/src.git fetch -q /tmp/full.bundle "+HEAD:refs/heads/main" && sudo rm /tmp/full.bundle'
   ```
8. **更新 CI Secrets**：按第 7 节更新 `DEPLOY_HOST` 与 `DEPLOY_KNOWN_HOSTS`。
9. **首次发布**：`gh workflow run ci-cd.yml`，然后用 `bakki status` 检查。
10. **恢复数据**：如果有备份，按 6.2 节覆盖线上库。
11. **域名**：DNS 解析改到新 IP；`.env` 中设置 `SITE_ADDRESS`（见第 10 节）。

## 9. 故障排查

| 现象 | 排查方向 |
|---|---|
| CI 的 deploy 任务超时或很慢 | 一次推送的新增内容太大（跨境传输慢），按 4.2 节先从本地填充服务器 |
| CI 报 `Permission denied (publickey)` | `DEPLOY_SSH_KEY` 与服务器 deploy 用户的 `authorized_keys` 不匹配，按第 7 节轮换 |
| CI 报 `Host key verification failed` | 服务器重建或主机公钥变化，按第 7 节更新 `DEPLOY_KNOWN_HOSTS` |
| CI 报 `bundle prerequisites missing` | 服务器源码镜像缺少基线提交（例如服务器重建后），按 8.7 节重新填充 |
| 服务器上构建失败 | 查看 CI 日志中的 docker build 输出。常见原因：国内镜像源暂时不可用（可在 `.env` 中设置 `BUILD_GOPROXY`、`BUILD_NPM_REGISTRY` 换源）；依赖要求访问境外网络 |
| 发布后自动回滚（`release ... is unhealthy`） | CI 日志里有最近的容器日志。常见原因：api 连不上数据库、迁移失败、Caddyfile 写错 |
| 网站打不开 | `bakki status`、`bakki-compose ps`；`curl -s localhost/api/readyz`；检查腾讯云防火墙 |
| `/api/readyz` 返回 503 | 数据库不可用：`bakki-compose logs db` |
| HTTPS 证书申请失败 | 域名没有解析到本机、80 端口没有放行，或备案还没通过；查看 `bakki-compose logs web` |
| 磁盘占满 | `docker system df`；`docker builder prune -f`；检查 `backups/` 目录 |
| 用 `ssh bakki 'bash -s' < 脚本` 执行到一半就停止 | `docker compose exec` 读走了标准输入中剩余的脚本。给 exec 加 `< /dev/null`，或者把脚本上传成文件后再执行 |

## 10. 域名与 HTTPS

> 当前状态：已按下面的步骤启用（2026-12-22）。服务器 `.env` 中是 `SITE_ADDRESS=bakki.art, www.bakki.art`。换服务器或换域名时照此重做。

1. DNS 添加两条 A 记录：`bakki.art` 和 `www.bakki.art`，都指向服务器 IP。（2026-12 已完成）
2. 修改服务器配置：`ssh bakki`，然后 `sudo -u deploy vi /opt/bakki/.env`，设置 `SITE_ADDRESS=bakki.art, www.bakki.art`。
3. `bakki-compose up -d`：web 容器以新配置重建，Caddy 自动申请并续期证书（证书保存在 `caddy_data` 卷中）。
4. 验证：`curl -I https://bakki.art`。HTTP 会自动跳转到 HTTPS。
5. 回退：把 `SITE_ADDRESS` 改回 `:80` 再执行一次 `bakki-compose up -d`。切换后通过 IP 访问会失效（Caddy 只响应配置的域名），这是预期行为。
6. 后续：在 `web/src/config/site.ts` 填写备案号；把 7 个项目仓库 README 里的旧博客链接（`rh670892215.github.io`）改为新地址；考虑让旧博客跳转到新站。

## 11. 安全基线

- SSH 只允许密钥登录，禁止 root 登录；CI 部署密钥强制绑定到发布脚本，权限最小。
- 数据库不映射宿主机端口；api 容器以非 root 用户运行在 scratch 镜像中。
- Caddy 默认添加 `X-Content-Type-Options`、`Referrer-Policy`、`X-Frame-Options`，并隐藏 `Server` 响应头。
- 文章中的 HTML 经过白名单过滤。
- 系统的自动安全更新（unattended-upgrades）已默认开启。
