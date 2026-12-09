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
| `web/content/` | 站点内容：博客文章（Markdown + 同目录配图）、学习路线、书架 |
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

## 写博客

每篇文章一个目录，目录名即网址（`/blog/<slug>`，只用小写字母、数字、连字符）：

```
web/content/blog/linux-kernel/
├── index.md        正文
└── fig-01.webp     配图，正文里用相对路径 ![说明](./fig-01.webp)
```

```markdown
---
title: 文章标题
date: 2026-12-08          # YYYY-MM-DD，按此排序
summary: 一句话摘要        # 显示在列表页
tags: [Go, 并发]
draft: false              # true：只在本地 pnpm dev 可见，不会发布
---
```

写完 `git push` 即发布（约 1.5 分钟）。本地预览：`cd web && pnpm dev`（新增配图后需重启以同步）。
也可以直接在 GitHub 网页上编辑 `web/content/blog/` 下的文件并提交。

迁移旧 Hexo 文章（自动转换配图为 WebP、清理 Hexo 专有写法，需 `brew install webp`）：

```bash
cd web && pnpm import-hexo ~/files/blog/source "_posts/<文件名>.md" <slug> <YYYY-MM-DD>
```

## 学习路线与书架

内容与博客一样放在 `web/content/` 下，改完 `git push` 即发布。构建时会校验所有引用，写错 slug 或 id 会直接构建失败。

| 文件 | 页面 | 说明 |
|---|---|---|
| `content/learn/backend.yaml` | `/learn/backend` | 后端路线 |
| `content/learn/frontend.yaml` | `/learn/frontend` | 前端路线 |
| `content/learn/ai.yaml` | `/learn/ai` | AI 路线 |
| `content/shelf.yaml` | `/shelf` | 书架：书与学习资料 |

路线图结构：阶段 → 主题。每个主题有 `status`（`done` 已学 / `learning` 学习中 / `planned` 计划），可选 `posts`（引用博客文章 slug）与 `resources`（引用书架条目 id）；每个阶段可写一个 `practice`（阶段作品）。
学完一个主题：把状态改成 `done`，在 `posts` 里挂上笔记即可。

书架条目：`kind`（book / course / doc / video）、`status`（read / reading / want）、`tracks`（backend / frontend / ai / general）、`desc` 客观介绍、`note` 自己的一句收获、`post` 对应的读书笔记。

## 实践作品（规划）

学习过程中做的小网站和后端系统放在仓库的 `labs/<slug>/` 下，与主站同仓库、同流水线发布：

- **前端小站**：任意静态站点（纯 HTML 或带构建的 Vite 项目），构建产物挂在 `/labs/<slug>/`
- **后端系统**：带 Dockerfile 的独立服务，作为 compose 中的独立容器运行（限制内存），由 Caddy 转发 `/labs/<slug>/api/*`；数据用独立的数据库，与主站隔离

这套约定在第一个作品出现时实现，届时在"项目"页与对应路线的阶段作品中链接。

## 新增功能模块

博客是第一个模块，其余模块照同样的结构加：

| 层 | 位置 | 说明 |
|---|---|---|
| 前端路由 | `web/src/app/<module>/` | 页面 |
| 前端逻辑 | `web/src/features/<module>/` | 数据读取、组件，模块之间互不引用 |
| 导航 | `web/src/config/site.ts` | 在 `nav` 里登记 |
| 后端 | `api/internal/<module>/` | handler + 存储，在 `httpapi.New` 中挂到 `/api/<module>/` |
| 表结构 | `api/internal/store/migrations/` | 新增迁移文件，随发布自动执行 |

前端是静态导出：页面在构建期生成，运行时的动态数据（阅读量、留言、登录态等）由浏览器调用 `/api/*` 获取。
若将来某个模块需要按请求服务端渲染，可把 web 切换为 Next standalone 模式（多一个 Node 容器），页面代码基本不变。

## 发布流程

推送到 `main` → GitHub Actions 依次执行：

1. `api` / `web` 两个检查任务并行（vet / test / lint / build），不通过则不发布
2. 只打包服务器还没有的提交（`git bundle` 增量包：改代码几 KB，新文章只传一次它的配图），经 SSH 送达
3. 服务器把增量并入源码镜像 `src.git`，导出该提交的源码，用国内镜像源构建 `bakki-api:<sha>`、`bakki-web:<sha>`（构建缓存常驻，通常 1–2 分钟）
4. `docker compose up --wait` 等待健康检查 → 经 Caddy 请求 `/api/readyz` 冒烟测试
5. 任一步失败自动回滚到上一版本；服务器保留最近 5 个版本用于手动回滚

为什么这样设计：GitHub runner → 北京的跨境 SSH 实测只有 10–15KB/s，传送镜像（~29MB）需要 45 分钟，每次传整个仓库也会随内容增长越来越慢；
增量提交通常只有几 KB，而服务器访问 goproxy.cn / npmmirror / Docker Hub 镜像都很快。
单次新增配图建议控制在 10MB 以内（约 10 分钟传输；发布任务超时为 20 分钟）。

CI 需要的仓库 Secrets：

| 名称 | 内容 |
|---|---|
| `DEPLOY_HOST` | 服务器 IP |
| `DEPLOY_SSH_KEY` | 部署私钥（服务器端被强制绑定到 `deploy.sh`，无 shell / pty / 转发权限） |
| `DEPLOY_KNOWN_HOSTS` | 服务器 SSH 主机公钥（防中间人） |

## 运维

服务器目录 `/opt/bakki`：`.env`（密钥与配置，不进仓库）、`docker-compose.yml`（随发布更新）、`src.git`（源码镜像）、`releases/`、`backups/`、`bin/`。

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
