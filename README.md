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
| `.github/workflows/` | CI（vet / test / lint / build）与 CD（经 SSH 送源码，服务器构建并发布） |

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

1. `api` / `web` 两个检查任务并行（vet / test / lint / build），不通过则不发布
2. `git archive` 打包源码（几十 KB），经 SSH 送达服务器
3. 服务器 `deploy.sh` 用国内镜像源构建 `bakki-api:<sha>`、`bakki-web:<sha>`（构建缓存常驻，通常 1–2 分钟）
4. `docker compose up --wait` 等待健康检查 → 经 Caddy 请求 `/api/readyz` 冒烟测试
5. 任一步失败自动回滚到上一版本；服务器保留最近 5 个版本用于手动回滚

为什么在服务器上构建：GitHub runner → 北京的跨境 SSH 实测仅约 11KB/s，传送镜像（~29MB）需要 45 分钟；
源码只有几十 KB，而服务器访问 goproxy.cn / npmmirror / Docker Hub 镜像都很快。

CI 需要的仓库 Secrets：

| 名称 | 内容 |
|---|---|
| `DEPLOY_HOST` | 服务器 IP |
| `DEPLOY_SSH_KEY` | 部署私钥（服务器端被强制绑定到 `deploy.sh`，无 shell / pty / 转发权限） |
| `DEPLOY_KNOWN_HOSTS` | 服务器 SSH 主机公钥（防中间人） |

## 运维

服务器目录 `/opt/bakki`：`.env`（密钥与配置，不进仓库）、`docker-compose.yml`（随发布更新）、`releases/`、`backups/`、`bin/`。

`/opt/bakki` 只对 `deploy` 用户可见，日常操作用 bootstrap 安装的别名（以 `deploy` 身份执行）：

```bash
ssh bakki
bakki status                     # 当前版本 / 可回滚版本 / 容器状态
bakki rollback [sha]             # 回滚（默认上一版本）
bakki-compose logs -f api        # 查看日志（任意 docker compose 子命令）
bakki-backup                     # 立即备份数据库
```

- **备份**：每天 04:15 `pg_dump` 到 `/opt/bakki/backups`，保留 14 天。备份与数据同盘，只防误操作；整机故障依赖腾讯云快照（建议在控制台开启定期快照），后续可加 COS 异地备份。
- **服务器初始化**（新机器或重建）：安装 Docker 后执行 `deploy/server/bootstrap.sh`，用法见脚本头部注释。

## 启用域名与 HTTPS（ICP 备案通过后）

1. DNS 添加 A 记录：`bakki.art`、`www.bakki.art` → 服务器 IP
2. 服务器 `/opt/bakki/.env` 设置 `SITE_ADDRESS=bakki.art, www.bakki.art`
3. `bakki-compose up -d`：web 容器以新配置重建，Caddy 自动申请并续期证书
