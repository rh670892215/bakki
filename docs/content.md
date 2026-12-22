# 内容维护

站点内容都是 `web/content/` 下的 Markdown 与 YAML 文件。改完 `git push` 即发布；构建时会校验所有引用，写错会构建失败，不会上线失效链接。

也可以直接在 GitHub 网页上编辑这些文件并提交，效果相同。

## 1. 博客文章

### 目录结构
```
web/content/blog/<slug>/
├── index.md          正文
├── fig-01.webp       配图（与正文放在一起）
└── fig-02.webp
```
- `slug` 就是网址 `/blog/<slug>`，只能使用小写字母、数字、连字符，例如 `go-gmp`。
- 正文里用相对路径引用配图：`![说明](./fig-01.webp)`。构建时配图会同步到 `/assets/blog/<slug>/`。
- 配图优先使用 WebP。截图类用无损压缩（`cwebp -lossless`），照片或扫描件用 `cwebp -q 90`。一次新增的配图控制在 10MB 以内。

### Front matter
```markdown
---
title: "文章标题"
date: 2026-12-12          # 必填，YYYY-MM-DD；列表按它倒序排列
summary: "一句话摘要"      # 显示在列表页和文章页导语
tags: ["Go", "并发"]       # 第一个标签显示在卡片上；博客页可按标签筛选
draft: false              # true：只在本地 pnpm dev 中可见，不生成线上页面
---

正文从二级标题（##）开始。页面标题本身是一级标题，目录只收录二级和三级标题。
```

### 支持的写法
- GitHub 风格 Markdown：表格、任务列表、删除线、自动链接。
- 代码块：标注语言后由 Shiki 高亮，例如 ```` ```go ````；未标注的按纯文本显示。
- 内嵌 HTML：允许，但会按 GitHub 白名单过滤（去掉 `<script>`、事件属性、内联样式；不认识的标签只保留文字）。可用 `<mark>` 做高亮。
- **注意**：以 HTML 标签开头的行会被整行当作 HTML，行里的 Markdown 语法不会被解析。这种情况下图片请写成 `<img src="./fig-01.webp" alt="">`。

### 迁移旧 Hexo 文章
```bash
cd web && pnpm import-hexo <hexo-source-dir> "_posts/<文件名>.md" <slug> <YYYY-MM-DD> [--draft] [--force]
```
脚本会自动完成：转换 front matter；清理 Hexo 和 CSDN 的专有写法（`<!-- more -->`、`@[TOC]`、`<font>`、`==高亮==` 等）；规范标题层级；下载远程图片、转成 WebP 并按 `fig-NN` 命名。导入后请补上 `summary` 和 `tags`，再通读一遍。需要先安装 `cwebp`（`brew install webp`）。

## 2. 学习路线（`content/learn/{backend,frontend,ai}.yaml`）

对应页面：`/learn/backend`、`/learn/frontend`、`/learn/ai`。

```yaml
title: 后端
summary: 路线说明（显示在页面导语）
basis:                         # 路线依据，显示为链接
  - label: roadmap.sh · Backend（2026-11）
    url: https://roadmap.sh/backend
stages:
  - id: be-go                  # 全局唯一（三个文件之间也不能重复）；也是页面锚点 /learn/backend#be-go
    title: Go 语言与运行时
    weeks: 3 周                # 选填：估时，按每周 8–10 小时、只算必修主题
    goal: 这个阶段要达到的能力
    topics:
      - name: 调度器 GMP
        status: done           # done 已学（有笔记或实践）| learning 学习中 | planned 计划
        optional: true         # 选填：选修，页面上会标出，不计入估时
        posts: [go-gmp]        # 选填：博客文章 slug，可多个
        resources: [go-design] # 选填：书架条目 id，可多个（成体系的书、课程、文档）
        links:                 # 选填：不进书架的单篇参考资料（文章、规范、某一页官方文档）
          - label: Go Blog · The Green Tea Garbage Collector
            url: https://go.dev/blog/greenteagc
    practice: 阶段作品建议（选填）
```

- **学完一个主题**：把 `status` 改为 `done`，在 `posts` 里挂上笔记。阶段、计划、首页的进度都会自动重新计算。
- **新增阶段**：设置全局唯一的 `id`，并**必须**把它加进 `plan.yaml` 的某个阶段（见下一节）。
- **`resources` 还是 `links`**：值得"读完"的成体系资料放书架，用 `resources` 引用；只为某个主题引用一次的文章或文档页，直接写 `links`，不要往书架里塞。
- **链接必须实际访问确认**（AGENTS.md R15）。批量核对的做法见 development.md 第 5 节。
- 原则：`done` 只根据已有的笔记或实践来标。
- 全程只做一个主项目"学习助手"，各阶段的 `practice` 描述的是这一步给它加什么。想换主项目时，要把三个文件里的 `practice` 一起改。

## 3. 学习计划（`content/learn/plan.yaml`）

对应页面：`/learn`。把三条路线的阶段串成按时间推进的学习计划。

```yaml
goal: 计划目标（页面导语）
assumption: 时长估算的前提（显示在总进度旁）
basis:                         # 为什么这样排：每条一段话
  - 这是工程岗，不是算法岗……
habits:                        # 贯穿全程的做法
  - 每学完一个主题写一篇笔记……
checkpoints:                   # 关键节点
  - when: 阶段 1 结束（约第 3 个月）
    what: 到这一步具备了什么
phases:
  - title: 前端地基
    weeks: 10–11 周
    why: 为什么排在这里
    stages: [fe-web, fe-html, fe-css, fe-design, fe-js]   # 引用路线文件中的阶段 id
    milestone: 这个阶段的里程碑作品
```

校验规则：每个阶段 id 必须存在；每个阶段**必须且只能**出现在一个 phase 中，否则构建失败。

`basis` 里的数字来自 2026-12 对公开招聘描述与面经的整理，原始材料在本机的 `.research/` 目录（不进仓库）。修改这些数字前先看原始材料；重新调研后要连同 `checkpoints` 与各阶段的 `weeks` 一起更新。

## 4. 面试准备（`content/interview.yaml`）

对应页面：`/interview`。

```yaml
published: true                # false：不公开面试准备页，导航入口也会隐藏
sections:
  - id: go                     # 唯一；也是页面锚点 /interview#go
    title: Go 语言
    relates: [be-go]           # 相关学习阶段 id
    resources: [go-questions]  # 书架条目 id（题库、面经来源）
    questions:
      - q: 题目
        status: reviewing      # ready 已掌握 | reviewing 复习中（有笔记，待复习）| todo 待准备
        posts: [go-gmp]        # 能回答这道题的笔记
```

标记 `ready` 的标准：不看资料，3 分钟内讲清原理、举出例子、说出取舍。

## 5. 书架（`content/shelf.yaml`）

对应页面：`/shelf`。学习路线和面试准备通过 `id` 引用这里的条目。

```yaml
items:
  - id: ai-agent-book          # 唯一，被其他文件引用；改名时要同步修改引用处
    title: 深入理解 AI Agent：设计原理与工程实践
    author: 李博杰
    kind: book                 # book 书 | course 课程 | doc 文档 | video 视频 | qbank 题库 / 面经
    status: want               # read 读过 | reading 在读 | want 想读
    tracks: [ai]               # backend | frontend | ai | general，可多选
    desc: 客观介绍
    note: 自己的一句收获（选填，显示为引用样式）
    url: https://...           # 阅读地址（选填）
    post: some-slug            # 对应的读书笔记（选填）
```

收录偏好（站主明确表达过）：**开源或可免费在线阅读、中文为主、成体系、偏工程实践、内容新、社区认可度高**。新增条目前，先确认链接能正常打开。

## 6. 项目（`web/src/features/projects/projects.ts`）

对应页面：`/projects`；`featured: true` 的项目会显示在首页。字段：`name`、`kind`、`summary`、`stack`、`size`（代码规模）、`year`、`repo`、`post`（实现笔记）、`reference`（参考的教程）。

- 代码规模和特性要对照源码核实。
- 参考了教程的项目**必须**填写 `reference`。

## 7. 站点配置（`web/src/config/site.ts`）

| 字段 | 说明 |
|---|---|
| `name`、`title`、`description`、`author`、`github` | 站点名称、描述、作者与 GitHub 地址 |
| `url` | 正式域名，用于 canonical、站点地图、RSS 与分享卡片里的绝对地址 |
| `avatar` | 头像路径（文件在 `web/public/`）。现在用的是站主 GitHub 账号的头像 |
| `tagline` | 首页首屏里的一句话介绍。现有内容是站主确认过的事实陈述；**修改前要问站主**；留空则不显示 |
| `icp`、`police` | ICP 备案号与公安备案号。填写后显示在页脚并链接到对应的备案系统；留空则不显示 |
| `nav` | 导航。每项有 `href`、`label`（中文名）、`en`（英文小标注）、`desc`（首页目录里的一句功能性说明） |

本站技术栈的文字说明在 `web/src/config/stack.ts`，首页与关于页共用。

## 8. 关于页的个人介绍（`content/about.md`，可选）

想在关于页放一段自我介绍时，新建 `web/content/about.md`，直接写 Markdown 正文（写法与博客相同，不需要 front matter）。文件不存在或为空时，关于页不显示这一节。这段文字代表站主本人，**只能由站主撰写**。

## 9. 自动生成的内容

- **首页**：四格入口里的数字（文章数、已学主题数、项目数、书架条目数）、学习计划各阶段的进度刻度、"正在学"（`status: learning` 的主题）、最新 6 篇文章、`featured` 项目。
- **文章页**："这篇笔记的位置"——引用了这篇文章的学习主题、项目与书架条目；估算的阅读时长；上一篇 / 下一篇。
- **关于页**：写得最多的方向（按博客标签统计）、文章数、项目数、开始写作的年份。
- **进度**：学习路线、学习计划、面试准备的进度，都根据 `status` 字段自动统计。
- **站内搜索、站点地图、RSS**：每次构建时根据内容重新生成。
