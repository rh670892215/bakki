# 开发指南

## 1. 环境要求

| 工具 | 版本 / 说明 | 用途 |
|---|---|---|
| Node.js | ≥ 20.9（CI 使用 26） | 前端 |
| pnpm | 10.33.3（与 `web/package.json` 的 `packageManager` 一致） | 前端依赖 |
| Go | 1.27（本地版本更低也可以：`GOTOOLCHAIN=auto` 会按 `go.mod` 自动下载） | 后端 |
| Docker | 可选 | 本地数据库 |
| cwebp | `brew install webp` | 导入旧文章时转换配图 |
| Google Chrome | 可选（可用 `CHROME` 环境变量指定路径） | `scripts/check-overflow.sh`、截图检查 |

## 2. 初次安装

```bash
git clone https://github.com/rh670892215/bakki.git && cd bakki
git config user.name "bank"
git config user.email "58291732+rh670892215@users.noreply.github.com"   # 仓库级身份，不要用公司邮箱
cd web && pnpm install          # web/.npmrc 固定使用公共 npm 源
```

## 3. 本地运行

**只改前端或内容**（最常见）：

```bash
cd web && pnpm dev     # http://localhost:3000（请用 localhost，不要用 127.0.0.1，否则开发资源会被跨源保护拦下）
```

页脚与首页的服务状态会显示"服务不可用 / 异常"，这是正常的，因为本地没有启动后端。

**前后端一起**：

```bash
docker compose -f deploy/docker-compose.dev.yml up -d       # Postgres：127.0.0.1:5432，用户名、密码、库名都是 bakki
cd api && DATABASE_URL='postgres://bakki:bakki@localhost:5432/bakki?sslmode=disable' go run ./cmd/server
cd web && pnpm dev                                           # /api/* 自动转发到 :8080
```

**预览生产构建**：

```bash
cd web && pnpm build && python3 -m http.server 4173 --directory out
# 注意：python 服务器不会做 Caddy 那样的 try_files，需要访问 /blog.html 这类带 .html 的地址
```

## 4. 代码规范

### 通用
- 注释和界面文案用中文；标识符用英文。注释说明"为什么"，而不是复述代码在做什么。
- 不引入非必要的依赖。新增依赖前确认它在国内服务器上能正常安装、构建期不访问境外网络（见 AGENTS.md R8）。

### 前端
- TypeScript 严格模式；ESLint 使用 `eslint-config-next`（`pnpm lint`）。
- 文件组织：路由放在 `src/app/`，模块的数据层与组件放在 `src/features/<module>/`，全站共享组件放在 `src/components/`。
- 默认写服务端组件；只有需要交互的部分才加 `"use client"`。客户端组件不能引入使用 `node:fs` 的模块（见 AGENTS.md R5）。
- 颜色只使用 `globals.css` 中定义的语义变量（`bg-base`、`bg-surface`、`bg-surface-2`、`text-fg`、`text-fg-2`、`text-muted`、`text-subtle`、`border-line`、`text-accent-text`、`bg-accent` 等），不写死颜色值——写死的颜色在暗色主题下会出错。强调色只用于当前项、链接悬停、进度"已学"、焦点环这类小面积的地方。
- **改完样式亮暗两套都要看**（页眉右侧的按钮可以切换）。
- 布局沿用现有模式：页面最外层是 `shell` 套 `wrap`；用 `PageHead` 起头，每个分区是一个 `sect`、用 `SectionHead`（带编号）起头；列表用行（`row`，整行可点、悬停垫底色），成块的内容用悬停上浮的卡片（`tile`），需要并排时用多列网格（手机上收成单列）。要滚动到才浮现的块加 `data-reveal`，这类元素自己不要写 `transition`。各个类的说明在 `globals.css` 里对应的注释和 docs/architecture.md 3.6 节。
- 两个容易踩的类名：`text-base` 在本站是"文字用底色"（16px 字号写 `text-[1rem]`）；`overline` 是 Tailwind 自带的文字装饰，等宽强调色小标用 `eyebrow`。
- 字体分工：正文与标题用默认无衬线；编号、日期、计数、导航、按钮与强调色小标用等宽（`meta`、`eyebrow` 或 `font-mono`）。成段的中文不要用等宽——字距会松。
- 进度一律用 `components/progress.tsx` 里的组件，不要另写进度条；编码约定见该文件头部注释。
- 文字链接：正文内用 `u-link`；整行可点的列表项用 `group`，悬停时整行出现底色、标题变为强调色。
- 图标在 `components/icons.tsx`，路径取自 Lucide；不要引入图标库。
- 页面元数据一律用 `src/config/meta.ts` 的 `pageMeta()` 生成（标题、描述、canonical、分享卡片），不要手写 `openGraph`：Next 的 metadata 是浅合并，页面一旦声明 `openGraph` 就会把布局里的站点名与分享图整体覆盖掉。
- JSX 文字中的引号使用中文引号（“”），英文直引号会被 ESLint 拦截（`react/no-unescaped-entities`）。

### 后端
- 只用标准库 `net/http` 做路由（Go 1.22+ 支持 `GET /path/{param}` 写法），不引入 Web 框架。
- 日志使用 `log/slog`（JSON 输出）。错误用 `fmt.Errorf("...: %w", err)` 包装。
- 测试使用表驱动写法（参考 `internal/httpapi/httpapi_test.go`），运行时加 `-race`。
- 表结构变更只能新增迁移文件，不修改已发布的迁移。

### Next.js 16 特别注意
本项目使用的 Next.js 16.5 与常见资料有明显差异。写代码前先查 `web/node_modules/next/dist/docs/`。已确认的要点：
- `params` 是 Promise：`const { slug } = await params`。
- 有全局类型辅助：`PageProps<"/blog/[slug]">`、`LayoutProps<"/">`，不需要 import。
- `dynamicParams` 只有在不开启 Cache Components 时才能使用（本项目没有开启）。
- 运行 `next dev` 时会重新生成 `web/AGENTS.md` 和 `next-env.d.ts`，前者已提交到仓库，后者在 `.gitignore` 中。

## 5. 验证

| 检查 | 命令 | 说明 |
|---|---|---|
| 后端 | `cd api && go vet ./... && go test -race ./...` | |
| 前端 | `cd web && pnpm lint && pnpm build` | 构建时会校验所有内容引用 |
| 移动端 | `cd web && bash scripts/check-overflow.sh [宽度...]` | 默认检查 360px 与 390px；退出码 0 表示通过 |
| 视觉 | Chrome 无头截图（见下文） | 改动页面后亲眼看一遍 |

交互（搜索面板、目录高亮、图片放大、筛选）改动后，请在浏览器里实际操作一遍。

截图示例（先启动 `python3 -m http.server 4173 --directory out`）：

```bash
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --hide-scrollbars \
  --window-size=1440,1600 --virtual-time-budget=6000 --screenshot=/tmp/page.png "http://127.0.0.1:4173/learn.html"
```

注意：无头 Chrome 的最小窗口宽度约 500px，**不要用截图来判断手机端效果**，请用 `check-overflow.sh`。

**核对外部链接**（新增或批量修改 `resources`、`links`、书架条目之后）：

```bash
cd web/content
grep -h -o -E "url: +https?://[^ ]+" learn/*.yaml shelf.yaml | sed -E "s/^url: +//" | sort -u \
  | xargs -P 16 -I{} curl -sS -L -m 25 -o /dev/null -A "Mozilla/5.0" -w "%{http_code} {}\n" {}
```

非 200 的逐个在浏览器里确认：有些站点对脚本返回 403 / 429（例如 w3.org、hello-algo.com），浏览器能正常打开；超时的重试一次。跳转到新地址的，把 YAML 里的地址换成最终地址。

## 6. Git 约定

- 直接在 `main` 上提交；推送即发布。改动较大或有风险时，先开分支、提 PR，等 CI 通过再合并。
- 提交信息格式：`type(scope): 摘要`，例如 `feat(blog): ...`、`fix(deploy): ...`、`docs: ...`；正文说明动机和取舍。
- 提交前确认：`git config user.email` 是 noreply 邮箱；没有提交 `.env`、密钥、`web/out/`、`web/public/assets/`。

## 7. 常见问题

| 问题 | 解决 |
|---|---|
| `pnpm install` 很慢或失败 | 确认 `web/.npmrc` 存在；国内网络可以临时加 `--registry=https://registry.npmmirror.com/`，但不要把这个地址写进仓库 |
| `go` 命令提示正在下载 go1.27 | 正常现象：`GOTOOLCHAIN=auto` 在按 `go.mod` 自动下载工具链 |
| 构建报 `unknown post "xxx"` | 某个 YAML 文件引用了不存在的文章 slug，按报错里的文件和位置修改 |
| 新增的配图在 dev 中不显示 | 配图在 `pnpm dev` / `pnpm build` 启动时同步一次，重启 dev 即可 |
| 改了 YAML 或 Markdown，dev 页面没变化 | 刷新页面即可（开发环境不缓存内容文件）。如果报 `unknown shelf item` 之类的错，是引用写错了，按报错修改 |
| dev 中 `/api/*` 返回 500 | 本地后端没有启动，或 `API_ORIGIN` 设置不对 |
