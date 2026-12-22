# AGENTS.md — 接手指南

本文件写给接手这个仓库的 **AI agent 与人类维护者**。动手前请完整读完；涉及具体领域时再读 `docs/` 下对应文档。

## 1. 项目是什么

- **bakki.art**：站主 bank 的个人网站（<https://bakki.art>），面向技术同行与面试官，**展示技术能力与学习习惯的个人名片**。
- 站主背景：互联网开发工程师（Go 后端，初级），前端与 AI 零基础；学习目标是 **全栈 + AI Agent 开发工程师**。网站上的学习路线、面试准备、书架都服务于这个目标。
- 网站本身就是作品：前端 Next.js 静态导出、Go 后端、PostgreSQL、Caddy、GitHub Actions 增量发布，全部自建，跑在一台腾讯云北京服务器上。

## 2. 阅读顺序

1. 本文件（规则与操作）
2. [`docs/architecture.md`](docs/architecture.md)：系统如何组成
3. 按任务选读：写内容 → [`docs/content.md`](docs/content.md)；改代码 → [`docs/development.md`](docs/development.md)；发布与服务器 → [`docs/operations.md`](docs/operations.md)；想改设计 → 先读 [`docs/decisions.md`](docs/decisions.md)
4. 改前端代码前：读 [`web/AGENTS.md`](web/AGENTS.md)，并查阅 `web/node_modules/next/dist/docs/` 中的对应章节（见规则 R3）

## 3. 仓库地图

```
.
├── AGENTS.md / README.md / docs/        文档
├── .github/workflows/ci-cd.yml           CI（api、web 检查）+ CD（deploy 任务）
├── api/                                  Go 后端
│   ├── cmd/server/main.go                入口：配置、HTTP 服务、优雅退出、healthcheck 子命令
│   ├── internal/httpapi/                 路由与处理器（/api/healthz、/api/readyz），含测试
│   ├── internal/store/                   pgx 连接池、goose 迁移
│   │   └── migrations/                   SQL 迁移文件（内嵌进二进制，启动时自动执行）
│   └── Dockerfile                        多阶段构建 → scratch 运行镜像
├── web/                                  Next.js 前端（静态导出）
│   ├── content/                          站点内容（站主日常只改这里）
│   │   ├── blog/<slug>/index.md + fig-*  博客文章与同目录配图
│   │   ├── learn/{backend,frontend,ai}.yaml   三条学习路线
│   │   ├── learn/plan.yaml               全栈 + AI Agent 学习计划（串联三条路线）
│   │   ├── interview.yaml                面试准备（高频题）
│   │   ├── shelf.yaml                    书架（书、课程、题库）
│   │   └── about.md                      （可选）关于页的个人介绍，只能由站主本人撰写
│   ├── src/app/                          路由（页面），以及 sitemap、robots、RSS、搜索索引、图标与分享卡片
│   ├── src/features/<module>/            各模块的数据层与组件：blog、learn、interview、shelf、projects、search、about
│   ├── src/components/                   全站共享组件：页眉（编号导航、滚动收起、手机抽屉菜单）、两侧竖栏、页脚、搜索面板、主题切换、页面眉题、滚动浮现、解码文字、标签面板、页内导航、进度图、图标
│   ├── src/config/site.ts                站点名称、域名、导航、头像、一句话介绍与备案号
│   ├── src/config/stack.ts               本站技术栈说明（首页与关于页共用）
│   ├── src/app/globals.css               设计变量（亮暗两套颜色、字体）、布局工具类、动效、正文排版
│   ├── public/avatar.jpg                 站主头像（取自 GitHub 账号），首页、导航、图标与分享卡片都用它
│   ├── scripts/                          sync-content-assets、import-hexo-post、check-overflow
│   ├── Caddyfile                         网关配置（打包进 web 镜像）
│   └── Dockerfile                        Node 构建 → Caddy 运行镜像
└── deploy/
    ├── docker-compose.yml                生产编排：web、api、db
    ├── docker-compose.dev.yml            本地开发数据库
    ├── .env.example                      服务器 .env 模板
    └── server/                           服务器脚本：bootstrap.sh（初始化）、deploy.sh（发布）、backup.sh（备份）
```

## 4. 常用命令

| 目的 | 命令 |
|---|---|
| 安装前端依赖 | `cd web && pnpm install` |
| 前端开发 | `cd web && pnpm dev`（http://localhost:3000，`/api/*` 转发到 :8080） |
| 本地数据库 | `docker compose -f deploy/docker-compose.dev.yml up -d` |
| 后端开发 | `cd api && DATABASE_URL='postgres://bakki:bakki@localhost:5432/bakki?sslmode=disable' go run ./cmd/server` |
| 后端检查 | `cd api && go vet ./... && go test -race ./...` |
| 前端检查 | `cd web && pnpm lint && pnpm build` |
| 移动端溢出检查 | `cd web && pnpm build && bash scripts/check-overflow.sh`（需 Chrome） |
| 迁移旧 Hexo 文章 | `cd web && pnpm import-hexo <hexo-source-dir> "_posts/<文件>.md" <slug> <YYYY-MM-DD>`（需 `brew install webp`） |
| 发布 | `git push origin main`（CI 自动发布，约 1–2 分钟） |
| 服务器状态 / 回滚 | `ssh bakki` 后执行 `bakki status`、`bakki rollback [sha]`（见 docs/operations.md） |

## 5. 必须遵守的规则

违反这些规则会导致构建失败、线上事故或泄露隐私。

- **R1 不提交任何密钥。** `.env`、私钥、令牌一律不进仓库。仓库是公开的。服务器配置在服务器的 `/opt/bakki/.env`，CI 密钥在 GitHub Secrets。
- **R2 提交身份必须是 GitHub 隐私邮箱。** 本仓库已设置仓库级身份（`bank <58291732+rh670892215@users.noreply.github.com>`）。提交前用 `git config user.email` 确认，**不要使用站主的公司邮箱**。
- **R3 Next.js 16 与你的训练数据不同。** 写前端代码前，先查 `web/node_modules/next/dist/docs/` 中的对应章节。本站已踩过的坑：`cacheComponents` / `partialPrefetching` 与静态导出不兼容；`params` 是 Promise；有全局类型 `PageProps<"/route">` 和 `LayoutProps<"/">`。
- **R4 前端是静态导出。** 页面在构建期生成，不能使用 Server Actions、cookies、生产环境 rewrites、默认图片优化，也不能使用读取请求的 Route Handler；动态路由必须提供 `generateStaticParams` 并设置 `dynamicParams = false`。只有"构建期就能算出结果"的 GET 路由可以用，并且必须写 `export const dynamic = "force-static"`（参考 `src/app/feed.xml/route.ts`、`sitemap.ts`）。运行时动态数据由浏览器调用 Go 的 `/api/*` 获取。
- **R5 客户端组件不能引入使用 `node:fs` 的模块。** 需要在客户端用到的常量与类型，放进不依赖 Node 的独立文件（参考 `src/features/shelf/meta.ts`）。
- **R6 内容引用在构建期校验，不要绕过。** 路线、计划、面试题、书架之间通过 slug / id 互相引用，写错会让构建失败（这是有意设计的）。新增内容类型时，也要实现同样的校验。
- **R7 npm 只用公共源。** `web/.npmrc` 固定为 `registry.npmjs.org`。站主本机的全局配置可能指向公司内部源，不得让内部源地址进入 lockfile 或仓库。
- **R8 不要用 `next/font/google` 或任何构建期访问境外网络的依赖。** 服务器在国内，构建在服务器上进行。字体用 `@fontsource-variable/*` npm 包；中文回落到系统字体。
- **R9 不要手动修改服务器上的 `docker-compose.yml`。** 每次发布都会用仓库里的版本覆盖它。服务器侧的配置只改 `/opt/bakki/.env`。
- **R10 不要修改已经发布的数据库迁移文件。** 表结构变更只能新增迁移文件。
- **R11 移动端不得横向溢出。** 改动样式或内容后，运行 `scripts/check-overflow.sh`，360px 与 390px 都必须通过。
- **R12 不要替站主撰写代表其本人的文案**（自我介绍、个人定位、大标题）。需要时向站主要素材，或给出只陈述事实的备选让站主确认。导航、说明这类功能性文案可以直接写。这类文案有两处：首页的一句话介绍（`src/config/site.ts` 的 `tagline`，以及首屏大字用的 `role` 与 `learning`——它们是同一句话拆开的两部分，要一起改；现有内容是站主确认过的事实陈述，修改前要再问）和关于页的个人介绍（`content/about.md`，目前没有）；留空时页面不显示对应区块。头像同理：用的是站主 GitHub 账号的头像，换图要站主同意。
- **R13 设计方向是站主选定的，不要自行改风格。** 现在的形式与交互借鉴自站主点名的两个开源个人站：v4.brittanychiang.com 与 hamishw.com（见 docs/decisions.md D11，里面记着三版被否决的设计和原因）。动视觉之前先打开这两个站对照；方向有疑问时，把可以点开的实站链接给站主挑，不要凭抽象概念设计，也不要只给示意图。颜色全部走 `web/src/app/globals.css` 里的变量，亮色在 `:root`、暗色在 `.dark`；组件里只用语义类名（`bg-base`、`bg-surface`、`text-fg`、`text-muted`、`border-line`、`text-accent-text` 等），不写死颜色值——否则另一套主题会坏。改完样式要亮暗两套、桌面与手机都看。借鉴来源的许可证声明在 `web/NOTICE.md`，页脚与关于页有署名链接，不要删。
- **R14 一次新增的配图控制在 10MB 以内。** CI 跨境传输只有 10–15KB/s，发布任务超时 20 分钟。批量新增大量内容时，按 docs/operations.md 的"大批量内容发布"先从本地填充服务器。
- **R15 数据要真实。** 学习路线的"已学"只根据已有笔记来标；项目的规模和特性要对照源码核实；外部链接加入前要实际访问确认（批量核对的命令见 docs/development.md 第 5 节）；页面上引用的统计数字要能在原始材料里复核。

## 6. 常见任务

### 写或修改一篇博客
1. 新建 `web/content/blog/<slug>/index.md`（slug 只用小写字母、数字、连字符），front matter 格式见 docs/content.md。
2. 配图放在同一目录，正文用相对路径 `![说明](./fig-01.webp)`，优先使用 WebP。
3. `cd web && pnpm dev` 预览（新增配图后需要重启 dev 才会同步）；`pnpm build` 确认构建通过。
4. 如果这篇文章对应学习路线的某个主题或某道面试题，顺手把 slug 挂到对应的 `posts` 字段上（见下一条）。

### 更新学习进度
在 `web/content/learn/<track>.yaml` 中找到对应主题：`status` 改为 `done`（或 `learning`），在 `posts` 里加上笔记的 slug。阶段、计划、首页的进度会自动重新统计。

### 新增学习主题或阶段
- 新主题：直接加到对应阶段的 `topics` 下。选修的加 `optional: true`；参考资料成体系的放书架用 `resources` 引用，单篇文章用 `links`（字段见 docs/content.md）。
- 新阶段：必须设置**全局唯一**的 `id`（例如 `be-xxx`），并**同时**把它加进 `web/content/learn/plan.yaml` 的某个阶段——计划要求每个阶段必须且只能出现一次，否则构建失败。
- 学习计划的排法有依据（`plan.yaml` 的 `basis`，原始调研材料在本机 `.research/`，不进仓库）。调整阶段先后之前先读 docs/decisions.md D12。

### 书架加条目、更新面试题
- 书架：在 `web/content/shelf.yaml` 中新增条目（id 唯一）。字段与收录偏好见文件头部注释。
- 面试题：在 `web/content/interview.yaml` 中修改 `status` 或 `posts`。若站主不想公开面试准备，把 `published` 设为 `false`，导航入口会随之隐藏。

### 新增或修改项目
编辑 `web/src/features/projects/projects.ts`。代码规模和特性要对照源码核实；参考了教程的项目，必须填写 `reference` 注明来源。

### 新增一个前端页面或模块
1. 路由放在 `web/src/app/<module>/page.tsx`；数据层与组件放在 `web/src/features/<module>/`。
2. 内容型模块的数据放在 `web/content/`，用 YAML 或 Markdown，在数据层里做校验（参考 `src/features/interview/interview.ts`）。
3. 在 `web/src/config/site.ts` 的 `nav` 中登记（`label` 中文名、`en` 英文小标注、`desc` 首页目录里的一句说明）。首页目录、页眉、页脚、站点地图与搜索都会自动带上它。
4. 页面风格沿用现有页面：最外层是 `<div className="shell"><div className="wrap">`；用 `PageHead`（等宽小标 + 解码出现的大标题 + 导语）起头；每个分区是一个 `<section className="sect">`，用 `SectionHead`（"01. 标题 ——"）起头；内容用行列表（`row`）、悬停上浮的卡片（`tile`）或带小三角的列表（`fancy-list`）；要滚动到才浮现的块加 `data-reveal`（参考 `src/app/projects/page.tsx`、`src/app/learn/page.tsx`）。
5. 需要被站内搜索找到的内容，在 `src/features/search/index.ts` 里加进索引。
6. 依次运行 `pnpm lint`、`pnpm build`、`scripts/check-overflow.sh`。

### 新增一个后端接口
1. 在 `api/internal/<module>/` 实现处理器；在 `api/internal/httpapi/httpapi.go` 的 `New` 中挂到 `/api/<module>/...`（使用 Go 1.22+ 的路由写法，如 `mux.HandleFunc("GET /api/xxx/{id}", ...)`）。
2. 需要建表时，在 `api/internal/store/migrations/` 新增 `0000N_xxx.sql`（goose 格式，包含 `-- +goose Up` 和 `-- +goose Down` 两段）。
3. 写表驱动测试（参考 `httpapi_test.go`），运行 `go vet ./... && go test -race ./...`。
4. 前端通过浏览器端的 `fetch("/api/...")` 调用（参考 `src/components/api-status.tsx`）。开发环境下 Next 会把 `/api/*` 转发到 :8080。

### 新增实践作品（labs，尚未实现）
约定见 docs/backlog.md 的"labs"一节。第一次实现时需要改三处：web 镜像构建（打包静态作品）、compose（后端作品的独立容器）、Caddyfile（转发 `/labs/<slug>/`）。

### 填写备案号、修改介绍与头像
`web/src/config/site.ts`：`icp`（ICP 备案号，显示在页脚并链接到工信部备案系统）、`police`（公安备案号，可选）、`tagline`（首页的一句话介绍）、`avatar`（头像路径，文件在 `web/public/`）。换头像后要重新生成图标与分享卡片（`src/app/` 下的 `favicon.ico`、`icon.png`、`apple-icon.png`、`opengraph-image.png`）。

### 域名与 HTTPS
已启用：`https://bakki.art` 与 `https://www.bakki.art`，证书由 Caddy 自动申请与续期。换服务器或换域名时的步骤见 docs/operations.md 的"域名与 HTTPS"一节。发布脚本的健康检查会随 `SITE_ADDRESS` 自动改走 HTTPS。

## 7. 完成标准

提交前逐项确认：

- [ ] `cd api && go vet ./... && go test -race ./...` 通过（改了后端时）
- [ ] `cd web && pnpm lint && pnpm build` 通过
- [ ] `cd web && bash scripts/check-overflow.sh` 输出 `NO OVERFLOW`（改了样式或内容时）
- [ ] 改了页面的，在桌面宽度下截图或在浏览器中亲眼看过
- [ ] `git config user.email` 是 noreply 邮箱；`git status` 中没有 `.env`、密钥、`out/`、`public/assets/` 等文件
- [ ] 提交信息采用 `type(scope): 摘要` 格式（`feat` / `fix` / `chore` / `docs`），正文说明为什么这样改
- [ ] 推送后确认 GitHub Actions 三个任务全部通过，并访问线上页面验证

## 8. 已知的坑

| 现象 | 原因与对策 |
|---|---|
| 构建报 `unknown post` / `unknown shelf item` / `stages not assigned` | 内容引用写错，或新阶段没有加进 plan.yaml。按报错信息修改对应的 YAML |
| 客户端组件构建失败，提示找不到 `fs` | 客户端组件间接引入了使用 `node:fs` 的模块，见 R5 |
| Markdown 图片显示成 `![](./fig.webp)` 这串文字 | 该行以 HTML 标签开头，整行被当作 HTML 块输出。改用 `<img src="./fig.webp" alt="">` |
| 文章内嵌的 HTML 被过滤 | 渲染器按 GitHub 白名单过滤 HTML（去掉 script、事件属性、内联样式）。需要新标签时，在 `src/features/blog/markdown.ts` 的 `sanitizeSchema` 中放行 |
| 无头 Chrome 按 390px 截图，右侧被截断 | 无头模式的最小窗口约 500px，截图不可信。手机宽度请用 `scripts/check-overflow.sh` 测量 |
| 发布成功了，浏览器里还是旧页面 | 浏览器缓存。强制刷新（Cmd+Shift+R）。网关已对页面发送 `Cache-Control: no-cache`（见 `web/Caddyfile`），正常情况下不会再出现；改 Caddyfile 时不要去掉这一条 |
| CI 部署卡住很久 | 跨境传输慢，一次推送的新增内容过大，见 R14 与 docs/operations.md |
| 服务器上 `ssh bakki 'bash -s' < 脚本` 执行到一半就停止 | `docker compose exec` 会读走标准输入里剩余的脚本。给 exec 加 `< /dev/null`，或者把脚本先上传成文件再执行 |
| ubuntu 用户读不到 `/opt/bakki` 下的文件 | 该目录只对 deploy 用户可见。使用 `bakki` 系列别名，或 `sudo -u deploy ...`；通配符要在 `sudo sh -c '...'` 内部展开 |
| 输入框写了 `outline-none` 仍有焦点框 | 全局焦点样式必须留在 `@layer base` 里，工具类才能覆盖它；不要把它移出这个层 |
| 暗色主题下某块颜色不对 | 组件里写死了颜色值，或用了不随主题变化的类名。改用 `globals.css` 里的语义变量 |
| 刷新时页面先亮后暗闪一下 | `layout.tsx` 的 `<head>` 里那段内联脚本（`THEME_SCRIPT`）被移走或改坏了。它必须在首次绘制前执行；它所在的 `theme-script.ts` 不能加 `"use client"`，否则服务端拿不到字符串 |
| `text-base` 没有改字号，文字反而看不见了 | 本站的主题里有一个叫 `base` 的颜色（页面底色），所以 `text-base` 是"文字用底色"。要 16px 字号写 `text-[1rem]` |
| 加了 `overline` 类的文字上方多了一条线 | `overline` 是 Tailwind 自带的文字装饰类。等宽强调色小标用的是 `eyebrow` |
| `hidden` / `md:hidden` 对某个元素不生效 | `globals.css` 里不在层内的组件类（如 `.hamburger`、`.drawer`、`.rail`）自己设了 `display`，优先级高于工具类。显示与隐藏写在该类自己的媒体查询里 |
| 页面下半部分是空白，或截图里内容不见了 | 带 `data-reveal` 的元素要滚动进视口才浮现（`components/reveal.tsx`）。整页截图前先把页面滚一遍；带 `data-reveal` 的元素自己不要再写 `transition`，悬停效果放到子元素上 |
| 手机上抽屉菜单位置不对、跟着页面滚动 | `position: fixed` 的元素有带 `transform` / `filter` / `backdrop-filter` 的祖先时会以那个祖先定位。抽屉与两侧竖栏必须放在 `#content` 和页眉之外 |
| 图标上的 `hidden` / `dark:hidden` 不生效 | 图标组件自带 `inline-block`，会和 `hidden` 抢 `display`。把显示与隐藏的类写在外面包一层的元素上（参考 `theme-toggle.tsx`） |
| 开发环境里交互不工作（主题切换、搜索） | 用 `http://localhost:3000` 访问。用 `127.0.0.1` 会被 Next 的跨源保护拦下开发资源，客户端脚本不加载 |
| 站主本机 zsh 输出大量 `_encode` / `_decode` 报错 | 站主 shell 插件的问题，与项目无关，可以忽略；需要干净输出时用 `bash -c '...'` |

## 9. 待办

见 [`docs/backlog.md`](docs/backlog.md)。
