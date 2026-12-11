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
cd web && pnpm dev     # http://localhost:3000
```

页脚的服务状态会显示"服务不可用"，这是正常的，因为本地没有启动后端。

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
- 颜色和字体只使用 `globals.css` 中定义的设计变量（`bg-paper`、`bg-card`、`text-ink`、`text-muted`、`border-line`、`text-clay` 等）。
- 布局沿用现有模式：容器 `mx-auto w-full max-w-[1280px] px-6 md:px-10`；页面标题 `text-5xl md:text-7xl font-semibold`；导语用 `font-serif`；分区用细线（`border-line-strong`）；卡片用 `rounded-2xl bg-card`。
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

截图示例（先启动 `python3 -m http.server 4173 --directory out`）：

```bash
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --hide-scrollbars \
  --window-size=1440,1600 --virtual-time-budget=6000 --screenshot=/tmp/page.png "http://127.0.0.1:4173/learn.html"
```

注意：无头 Chrome 的最小窗口宽度约 500px，**不要用截图来判断手机端效果**，请用 `check-overflow.sh`。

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
| dev 中 `/api/*` 返回 500 | 本地后端没有启动，或 `API_ORIGIN` 设置不对 |
