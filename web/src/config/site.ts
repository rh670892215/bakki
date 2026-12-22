// 全站配置。新增一个模块 = 在 src/app 下新建路由目录 + 在 nav 里登记一项。
// 这个文件不依赖 Node API，服务端与客户端组件都可以引用。

// 导航项：label 是中文名，en 是页面眉题里配的英文小标注，desc 是一句功能性说明（搜索与页面描述用）。
export type NavItem = { href: string; label: string; en: string; desc: string };

const nav: NavItem[] = [
  { href: "/blog", label: "博客", en: "Writing", desc: "Go 运行时、分布式系统、数据库与中间件的原理笔记" },
  { href: "/learn", label: "学习", en: "Roadmap", desc: "全栈 + AI Agent 的学习计划与三条路线，进度随笔记更新" },
  { href: "/interview", label: "面试", en: "Interview", desc: "按技术方向整理的高频题，关联学习路线与笔记" },
  { href: "/shelf", label: "书架", en: "Shelf", desc: "读过、在读和想读的书、课程与资料" },
  { href: "/projects", label: "项目", en: "Work", desc: "亲手实现一遍常用的基础设施" },
  { href: "/about", label: "关于", en: "About", desc: "这个网站，以及它是怎么搭起来的" },
];

export const site = {
  name: "bakki",
  title: "bakki · 岸",
  // 正式域名：用于 canonical、sitemap、RSS 与分享卡片里的绝对地址
  url: "https://bakki.art",
  description: "bank 的个人网站：技术文章、全栈与 AI Agent 学习路线、面试准备、书架与项目。",
  author: "bank",
  github: "https://github.com/rh670892215",
  // 头像：站主 GitHub 账号的头像（web/public/avatar.jpg），用在首页、导航与图标里。
  avatar: "/avatar.jpg",
  // 首页的一句话介绍。这是代表站主本人的文案，内容由站主确认（见 AGENTS.md R12）；留空则不显示。
  tagline: "Go 后端工程师，正在学全栈与 AI Agent",
  // 首屏大字用的是同一句话拆开的两部分："{role}" 一行，"正在学 {learning 轮换}" 一行。改 tagline 时这里要一起改。
  role: "Go 后端工程师",
  learning: ["全栈", "AI Agent"],
  // ICP 备案号，例如 "京ICP备2026000000号-1"。填写后显示在页脚并链接到工信部备案系统；留空则不显示。
  icp: "",
  // 公安联网备案号（可选），例如 "京公网安备 11000002000001号"。
  police: "",
  nav,
};
