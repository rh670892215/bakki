# bakki.art

bank 的个人网站：技术博客、全栈 + AI Agent 学习路线、面试准备、书架与项目。网站本身也是一个完整的全栈工程作品——前端、后端、数据库、网关、发布流水线全部自建。

> *bakki* 是古诺尔斯语的"岸"，与英语 *bank* 同源。

- **线上地址**：<https://bakki.art>
- **站点定位**：面向技术同行与面试官，展示技术能力与学习习惯的个人名片
- **维护者须知**：任何人或 AI agent 接手前，请先读 [`AGENTS.md`](AGENTS.md)

## 模块

| 页面 | 路由 | 内容来源 |
|---|---|---|
| 首页 | `/` | 头像与一句介绍、实时运行状态、带数字的四格入口、学习计划进度、最近文章、项目、本站技术栈 |
| 博客 | `/blog`、`/blog/<slug>` | `web/content/blog/<slug>/index.md`（27 篇已发布 + 1 篇草稿） |
| 学习 | `/learn`（全栈 + AI Agent 计划）、`/learn/frontend`、`/learn/backend`、`/learn/ai` | `web/content/learn/*.yaml` |
| 面试准备 | `/interview` | `web/content/interview.yaml` |
| 书架 | `/shelf` | `web/content/shelf.yaml` |
| 项目 | `/projects` | `web/src/features/projects/projects.ts` |
| 关于 | `/about` | 由博客、项目数据在构建时自动统计；可选的个人介绍来自 `web/content/about.md` |

另有站内搜索（⌘K）、RSS（`/feed.xml`）与站点地图，都在构建期生成。界面有明暗两套主题，默认跟随系统。

## 技术栈

| 层 | 选型 |
|---|---|
| 前端 | Next.js 16（App Router，**静态导出**）· React 19 · TypeScript · Tailwind CSS 4 |
| 内容 | Markdown / YAML 文件放在 git 里，构建期用 unified（remark / rehype）渲染，Shiki 高亮 |
| 后端 | Go 1.27 标准库 `net/http` · pgx · goose（内嵌迁移）· slog |
| 数据 | PostgreSQL 17，每日自动备份 |
| 网关 | Caddy 2：静态托管、反向代理 `/api/*`、自动 HTTPS、zstd 压缩 |
| 运行 | Docker Compose · 腾讯云轻量应用服务器（北京，2 核 4G，Ubuntu 26.04） |
| 发布 | GitHub Actions：检查 → 增量 git bundle 经 SSH 送达 → 服务器构建 → 健康检查 → 失败自动回滚 |

## 架构

```
浏览器 ──80/443──▶ web  (Caddy)  静态页面 + 自动 HTTPS
                     │ /api/*
                     ▼
                   api  (Go)     业务接口；启动时执行数据库迁移
                     │
                     ▼
                   db   (PostgreSQL 17)  仅容器内网可见

git push main ──▶ GitHub Actions ──SSH（只传新增提交）──▶ 服务器 deploy.sh
                  vet/test/lint/build                     构建镜像 → compose up --wait → 冒烟测试 → 失败回滚
```

## 快速开始

```bash
# 前端（http://localhost:3000）
cd web && pnpm install && pnpm dev

# 后端 + 本地数据库（需要 Docker；前端开发模式下 /api/* 自动转发到 :8080）
docker compose -f deploy/docker-compose.dev.yml up -d
cd api && DATABASE_URL='postgres://bakki:bakki@localhost:5432/bakki?sslmode=disable' go run ./cmd/server

# 提交前自检
(cd api && go vet ./... && go test -race ./...)
(cd web && pnpm lint && pnpm build && bash scripts/check-overflow.sh)
```

推送到 `main` 即自动发布，约 1–2 分钟上线。

## 文档

| 文档 | 内容 |
|---|---|
| [`AGENTS.md`](AGENTS.md) | **接手必读**：仓库地图、常用命令、必须遵守的规则、常见任务步骤、验证清单、已知的坑 |
| [`docs/architecture.md`](docs/architecture.md) | 系统组成、请求流程、前后端代码结构、内容模型 |
| [`docs/development.md`](docs/development.md) | 环境搭建、本地运行、代码规范、验证方法 |
| [`docs/content.md`](docs/content.md) | 博客、学习路线、学习计划、书架、面试题、项目的字段说明与写法 |
| [`docs/operations.md`](docs/operations.md) | 发布、回滚、日志、备份恢复、密钥轮换、服务器重建、故障排查 |
| [`docs/decisions.md`](docs/decisions.md) | 关键设计决策：背景、理由、代价、何时重新评估 |
| [`docs/backlog.md`](docs/backlog.md) | 待办与规划 |
