# bakki.art

bank 的个人网站：博客、项目与实验。

> *bakki* 是古诺尔斯语的"岸"，与英语 *bank* 同源。

## 架构

```
浏览器 ──80/443──▶ web   Caddy：静态站点 + 自动 HTTPS + 反代 /api/*
                     └──▶ api   Go：业务接口，启动时执行数据库迁移
                            └──▶ db    PostgreSQL 17（仅容器内网可见）
```

| 目录 | 内容 |
|---|---|
| `web/` | Next.js 16（App Router）+ React 19 + TypeScript + Tailwind CSS 4，静态导出 |
| `api/` | Go 1.27，标准库 `net/http` 路由 + pgx + goose 迁移 + slog |
| `deploy/` | 生产编排、本地开发数据库、服务器脚本 |
| `.github/workflows/` | CI（vet / test / lint / build）与 CD（构建镜像并经 SSH 发布） |

## 本地开发

```bash
# 数据库（需要本地 Docker）
docker compose -f deploy/docker-compose.dev.yml up -d

# API：http://localhost:8080
cd api && DATABASE_URL='postgres://bakki:bakki@localhost:5432/bakki?sslmode=disable' go run ./cmd/server

# 前端：http://localhost:3000（开发模式下 /api/* 自动转发到 :8080）
cd web && pnpm install && pnpm dev
```

提交前自检：

```bash
(cd api && go vet ./... && go test -race ./...)
(cd web && pnpm lint && pnpm build)
```

## 发布流程

推送到 `main` → GitHub Actions 依次执行：

1. `api` / `web` 两个检查任务并行
2. 在 runner 上构建 `bakki-api:<sha>`、`bakki-web:<sha>` 镜像
3. `docker save | zstd` 打包，连同 `deploy/docker-compose.yml` 经 SSH 送达服务器
4. 服务器 `deploy.sh` 加载镜像 → `docker compose up --wait` → 经 Caddy 请求 `/api/readyz` 冒烟测试
5. 任一步失败自动回滚到上一版本

为什么不用镜像仓库：服务器在国内，访问 GitHub / GHCR 不稳定；直接送达免去仓库依赖，镜像以 git SHA 为版本，服务器保留最近 5 个版本用于回滚。

CI 需要的仓库 Secrets：

| 名称 | 内容 |
|---|---|
| `DEPLOY_HOST` | 服务器 IP |
| `DEPLOY_SSH_KEY` | 部署私钥（服务器端被强制绑定到 `deploy.sh`，无 shell 权限） |
| `DEPLOY_KNOWN_HOSTS` | 服务器 SSH 主机公钥（防中间人） |

## 运维

服务器目录 `/opt/bakki`：`.env`（密钥与配置，不进仓库）、`docker-compose.yml`（随发布更新）、`releases/`、`backups/`、`bin/`。

```bash
ssh bakki
sudo -u deploy /opt/bakki/bin/deploy.sh status            # 当前版本 / 可回滚版本 / 容器状态
sudo -u deploy /opt/bakki/bin/deploy.sh rollback [sha]    # 回滚（默认上一版本）
cd /opt/bakki && sudo docker compose logs -f api          # 查看日志
sudo -u deploy /opt/bakki/bin/backup.sh                   # 立即备份数据库
```

- **备份**：每天 04:15 `pg_dump` 到 `/opt/bakki/backups`，保留 14 天。备份与数据同盘，只防误操作；整机故障依赖腾讯云快照（建议在控制台开启定期快照），后续可加 COS 异地备份。
- **服务器初始化**（新机器或重建）：安装 Docker 与 zstd 后执行 `deploy/server/bootstrap.sh`，用法见脚本头部注释。

## 启用域名与 HTTPS（ICP 备案通过后）

1. DNS 添加 A 记录：`bakki.art`、`www.bakki.art` → 服务器 IP
2. 服务器 `/opt/bakki/.env` 设置 `SITE_ADDRESS=bakki.art, www.bakki.art`
3. `cd /opt/bakki && sudo -u deploy docker compose up -d`：web 容器以新配置重建，Caddy 自动申请并续期证书
