# 架构

## 1. 系统总览

```
                         ┌──────────────── 腾讯云轻量服务器（北京，2C4G，Ubuntu 26.04）────────────────┐
                         │  Docker Compose 项目 bakki                                                     │
浏览器 ──80/443(TCP+UDP)─┼─▶ web  Caddy 2                                                                │
                         │     ├─ 静态文件：Next.js 构建产物（/srv）                                        │
                         │     ├─ /api/*  ──反向代理──▶ api  Go（:8080）                                   │
                         │     └─ 自动 HTTPS（SITE_ADDRESS 为域名时）                ├─ 启动时执行迁移       │
                         │                                                          └─▶ db  PostgreSQL 17  │
                         │                                                              （仅容器内网可见） │
                         └────────────────────────────────────────────────────────────────────────────────┘
```

- **web**：Caddy 镜像，内含 Next.js 静态导出的全部页面、配图与 `Caddyfile`。负责静态托管、`/api/*` 反代、压缩、安全响应头、证书。
- **api**：Go 单二进制，运行在 `scratch` 镜像中（只有二进制与 CA 证书），以非 root 用户运行。
- **db**：PostgreSQL 17，数据在命名卷 `pg_data` 中；不映射任何宿主机端口。

## 2. 请求流程

| 请求 | 路径 |
|---|---|
| 页面（如 `/blog/kafka`） | Caddy `try_files {path} {path}.html {path}/index.html` → 返回 `blog/kafka.html` |
| 静态资源 `/_next/static/*` | Caddy 直接返回，设置 `Cache-Control: immutable`（文件名带内容哈希） |
| 其余所有文件（页面、导航数据、RSS、搜索索引） | Caddy 设置 `Cache-Control: no-cache`：浏览器每次都向服务器确认，没变就返回 304。这样发布后不会继续显示旧页面 |
| 文章配图 `/assets/blog/<slug>/fig-*.webp` | 构建前从 `content/blog/<slug>/` 同步到 `public/assets/`，随页面一起托管 |
| 接口 `/api/*` | Caddy → `api:8080`（容器内网） |
| 不存在的页面 | Caddy `handle_errors 404` → `/404.html`（由 `src/app/not-found.tsx` 生成） |
| `/sitemap.xml`、`/robots.txt`、`/feed.xml`、`/search-index.json` | 构建期生成的静态文件，Caddy 直接返回 |

页面在构建期全部生成。浏览器端在运行时只发两类请求：服务状态探针（首页、页脚、关于页）请求 `/api/readyz`；站内搜索面板首次打开时加载 `/search-index.json`（静态文件）。

## 3. 前端（`web/`）

### 3.1 渲染模式
- 生产环境：`next.config.ts` 中 `output: "export"`，`next build` 产出 `out/` 纯静态目录。
- 开发环境：不导出，通过 `rewrites` 把 `/api/*` 转发到 `API_ORIGIN`（默认 `http://localhost:8080`），保证前后端同源、无需 CORS。
- `cacheComponents` 与 `partialPrefetching` **必须关闭**：它们与静态导出不兼容（见 Next 自带文档 `node_modules/next/dist/docs/app/guides/static-exports.md`）。
- 图片：`images.unoptimized = true`（静态导出不支持默认的图片优化）。配图在导入时就已转换成 WebP。

### 3.2 路由（`src/app/`）

| 路由 | 文件 | 说明 |
|---|---|---|
| `/` | `page.tsx` | 首页：首屏（头像、问候与一句介绍、实时状态）、四格入口（带实时数字）、学习计划进度、最近文章、项目、本站技术栈 |
| `/blog` | `blog/page.tsx` | 文章列表，按年份分组；客户端按标签筛选、按关键词过滤（`features/blog/blog-explorer.tsx`） |
| `/blog/[slug]` | `blog/[slug]/page.tsx` | 文章页；`generateStaticParams` + `dynamicParams = false`。含阅读进度、随滚动高亮的目录、"这篇笔记的位置"（反向引用）、上一篇 / 下一篇 |
| `/learn` | `learn/page.tsx` | 全栈 + AI Agent 学习计划总览（"学习"的第一个页签） |
| `/learn/[track]` | `learn/[track]/page.tsx` | frontend / backend / ai 三条路线（其余三个页签） |
| `/interview` | `interview/page.tsx` | 面试准备；`interview.yaml` 中 `published: false` 时返回 404 内容 |
| `/shelf` | `shelf/page.tsx` | 书架，客户端按方向和类型筛选 |
| `/projects` | `projects/page.tsx` | 项目 |
| `/about` | `about/page.tsx` | 关于：可选的个人介绍（`content/about.md`）、数字、写得最多的方向、联系方式、本站说明 |
| 404 | `not-found.tsx` | 导出为 `404.html` |
| `/sitemap.xml`、`/robots.txt` | `sitemap.ts`、`robots.ts` | 站点地图与爬虫规则，绝对地址取自 `site.url` |
| `/feed.xml` | `feed.xml/route.ts` | RSS 2.0 订阅源 |
| `/search-index.json` | `search-index.json/route.ts` | 站内搜索索引 |
| 图标与分享卡片 | `favicon.ico`、`icon.png`、`apple-icon.png`、`opengraph-image.png` | 图标是头像，分享卡片是暗色首页的首屏截图；都是静态文件 |

`sitemap.ts`、`robots.ts` 与两个 `route.ts` 都声明了 `export const dynamic = "force-static"`，在构建期生成静态文件——这是静态导出下唯一可用的路由处理方式。

### 3.3 模块（`src/features/`）

每个模块包含自己的数据层（构建期读文件、校验）与组件，模块之间只通过数据层的导出函数互相引用。

| 模块 | 数据层 | 读取的内容 |
|---|---|---|
| `blog` | `posts.ts`（列表、单篇、`postExists`）、`markdown.ts`（渲染） | `content/blog/<slug>/index.md` |
| `learn` | `tracks.ts`（`getTrack`、`getStageIndex`、`getPlan`） | `content/learn/*.yaml` |
| `interview` | `interview.ts`（`getInterview`、`interviewPublished`） | `content/interview.yaml` |
| `shelf` | `shelf.ts`（`getShelf`、`getShelfItem`）；`meta.ts`（客户端可用的常量与类型） | `content/shelf.yaml` |
| `projects` | `projects.ts`（TypeScript 常量） | — |
| `search` | `index.ts`（`buildSearchIndex`：汇总各模块标题）；`types.ts`（客户端可用的类型） | 上面各模块的数据层 |
| `about` | `about.ts`（`getAboutHtml`） | `content/about.md`（可选） |

另有两个只做"视图转换"的文件：`blog/refs.ts`（某篇文章被哪些学习主题、项目、书架条目引用）与 `learn/view.ts`（学习数据 → 进度组件的输入）。

### 3.4 内容模型："一份内容，多种视图"

```
content/blog/<slug>  ◀──posts──  learn/*.yaml（主题）  ◀──stages──  learn/plan.yaml（阶段）
        ▲                               │ resources
        │ posts                         ▼
interview.yaml（题目） ──resources──▶ shelf.yaml（书与资料） ──post──▶ content/blog/<slug>
        │ relates
        └────────────▶ learn/*.yaml（阶段 id）
```

- 文章只写在 `content/blog` 一处；学习路线、面试题、书架只**引用**文章的 slug，不复制内容。
- 所有引用都在构建期校验：文章不存在、书架 id 不存在、阶段 id 不存在或重复、阶段没有分配进学习计划，都会让构建失败。
- 草稿文章（`draft: true`）可以被引用（不报错），但不会生成页面，也不会显示链接。

### 3.5 Markdown 渲染管线（`features/blog/markdown.ts`）

```
remark-parse → remark-gfm → remark-rehype(allowDangerousHtml) → rehype-raw → rehype-sanitize
→ rehype-slug → 图片路径改写 → 宽表格包裹 → 收集目录 → Shiki 高亮 → rehype-stringify
```

- 允许文章内嵌 HTML（旧博客有整篇 HTML 导出的文章），但按 GitHub 白名单过滤（另外放行了 `<mark>`）。**sanitize 必须排在 slug 与 Shiki 之前**，否则生成的 id 与高亮样式会被过滤掉。
- 相对路径的图片 `./fig-01.webp` 会被改写为 `/assets/blog/<slug>/fig-01.webp`，并加上懒加载。
- 宽表格外面会包一层可横向滚动的 `div.table-wrap`，避免撑宽手机页面。
- 目录取 h2 / h3 两级。

### 3.6 设计系统
风格是"精致极简，明暗双主题"（取舍与来历见 decisions.md D11）。全部定义在 `src/app/globals.css`：

- **颜色**：语义变量，亮色定义在 `:root`，暗色定义在 `.dark`，再通过 `@theme inline` 映射成工具类——底色 `base`、卡片 `surface`、内嵌面 `surface-2`、线 `line` / `line-strong`、文字四级 `fg` / `fg-2` / `muted` / `subtle`、强调色 `accent`（图形用）与 `accent-text`（文字用，对比度更高）、表示"进行中"的 `warm`。
- **明暗主题**：`<html>` 上有 `dark` 类即为暗色（`@custom-variant dark`）。默认跟随系统；`components/theme-toggle.tsx` 负责手动切换并记到 `localStorage`，选择与系统一致时清掉记录、回到跟随系统。`layout.tsx` 的 `<head>` 里有一段内联脚本（`components/theme-script.ts`）在首次绘制前设置这个类，避免闪烁。代码高亮由 Shiki 同时输出两套颜色，CSS 按主题切换。
- **字体**：Geist（无衬线）与 Geist Mono（等宽），通过 `@fontsource-variable/*` 自托管；中文回落到系统字体。等宽只用于纯数字、日期与编号。
- **布局工具类**（`@utility`）：`frame`（居中主栏，宽屏时左右各一条发丝线）、`band`（主栏里的一个横向分区，统一左右内边距）、`card`（圆角卡片）、`leader`（标题与日期之间的点线）、`outline-year`（文章列表背后的大号镂空年份）、`meta`（等宽小标注）、`u-link`（正文内的文字链接）。
- **版式**：`components/section-label.tsx` 提供 `PageHead`（页面眉题）与 `SectionHead`（分区标题，带编号小标）。页面由若干 `band border-t border-line` 横条堆成。
- **导航**：`components/site-header.tsx` 是固定在顶部的悬浮胶囊——头像（回首页）、导航、搜索、主题切换；`site-nav.tsx` 在当前项下面画一块滑动的底色，位置直接写到 DOM 样式上。
- **动效**：`.rise`（进入时上浮淡入，用 `--i` 错开）、主题切换的圆形揭开（View Transitions）、文章阅读进度（`.read-progress`，由滚动位置驱动的纯 CSS）。全部尊重"减少动态效果"。
- **正文排版**：`@tailwindcss/typography`，通过 `--tw-prose-*` 变量统一配色。暗色下文章配图垫白底并略微压暗。

**进度的画法**（`components/progress.tsx`）：完成 = 强调色，进行中 = 暖色，未开始 = 浅灰，顺序固定；两个颜色在亮暗两种底色上都跑过配色校验；颜色从不单独承担含义（分段条配带数字的图例，列表里的状态标记形状各不相同）。三种形式：细分段条、图例、单位刻度（每个主题一根刻度）。

### 3.7 客户端组件
只有需要交互或浏览器能力的组件才是客户端组件，其余全部是构建期渲染的服务端组件：

| 组件 | 作用 |
|---|---|
| `components/site-nav.tsx` | 高亮当前页的导航项，并移动滑块 |
| `components/theme-toggle.tsx` | 明暗主题切换 |
| `components/command-palette.tsx` | 站内搜索面板（⌘K / Ctrl+K / `/`），原生 `dialog`，索引按需加载 |
| `components/api-status.tsx` | 调用 `/api/readyz` 的状态探针 |
| `features/blog/blog-explorer.tsx`、`features/shelf/shelf-explorer.tsx` | 筛选与过滤 |
| `features/blog/toc.tsx` | 文章目录的滚动高亮 |
| `features/blog/post-enhancer.tsx` | 给文章正文（静态 HTML）补上代码块"复制"按钮与配图点击放大 |

### 3.8 搜索引擎与分享
`layout.tsx` 设置 `metadataBase`（取自 `site.url`），各页面声明自己的 canonical 地址；文章页输出 `og:type=article` 与发布日期。全站共用一张分享卡片 `app/opengraph-image.png`。

## 4. 后端（`api/`）

| 文件 | 职责 |
|---|---|
| `cmd/server/main.go` | 读取环境变量；打开数据库、执行迁移；启动 HTTP 服务（读写超时、空闲超时）；收到 SIGINT / SIGTERM 后优雅退出（最多等待 10 秒）；`server healthcheck` 子命令供容器健康检查使用 |
| `internal/httpapi/httpapi.go` | 路由：`GET /api/healthz`（存活，不检查依赖）、`GET /api/readyz`（就绪，检查数据库）；panic 恢复中间件；JSON 响应工具函数 |
| `internal/store/store.go` | pgx 连接池（最大 10 个连接）；goose 迁移，迁移文件内嵌进二进制，执行时用 Postgres advisory lock 防止并发迁移 |
| `internal/store/migrations/` | SQL 迁移文件。目前只有基线迁移 `00001_baseline.sql` |

环境变量：

| 变量 | 默认值 | 说明 |
|---|---|---|
| `API_ADDR` | `:8080` | 监听地址 |
| `DATABASE_URL` | 必填 | Postgres 连接串，由 compose 根据 `.env` 拼接 |
| `GOMEMLIMIT` | compose 中设为 `256MiB` | Go 软内存上限 |

版本号在构建时通过 `-ldflags "-X main.version=<sha>"` 注入，接口会返回它，前端的状态探针会显示出来。

## 5. 部署形态（`deploy/`）

- `docker-compose.yml`：服务 `web`、`api`、`db`；镜像标签取自 `.env` 中的 `TAG`（当前上线的 git 提交 SHA），并设置 `pull_policy: never`，因为镜像在服务器本地构建。
- 启动依赖：`db` 健康 → `api` 健康（`/server healthcheck` 请求 `/api/readyz`）→ `web`。
- 命名卷：`caddy_data`（证书，必须持久化）、`caddy_config`、`pg_data`。
- 发布流程、服务器目录结构与运维操作见 [operations.md](operations.md)；设计取舍见 [decisions.md](decisions.md)。

## 6. 版本

| 组件 | 版本 |
|---|---|
| Next.js / React | 16.5.1 / 19.3.1 |
| Tailwind CSS | 4.3 |
| TypeScript | 5 |
| pnpm | 10.33.3（`package.json` 的 `packageManager`） |
| Node | 本地 ≥ 20.9；CI 与镜像构建使用 26 |
| Go | 1.27（`go.mod`；本地 `GOTOOLCHAIN=auto` 会自动下载） |
| pgx / goose | v5.13 / v3.30 |
| PostgreSQL | 17（`postgres:17-alpine`） |
| Caddy | 2（`caddy:2-alpine`） |
