// 全站配置。新增一个模块 = 在 src/app 下新建路由目录 + 在 nav 里登记一项。
// match：哪些路径算作该导航项（默认只有 href 自身及其子路径）；多个导航项都匹配时，取前缀最长的那个。
export type NavItem = { href: string; label: string; match?: string[] };

const nav: NavItem[] = [
  { href: "/blog", label: "博客" },
  { href: "/learn", label: "技术学习", match: ["/learn", "/learn/backend", "/learn/frontend"] },
  { href: "/learn/ai", label: "AI 学习" },
  { href: "/interview", label: "面试" },
  { href: "/shelf", label: "书架" },
  { href: "/projects", label: "项目" },
  { href: "/about", label: "关于" },
];

export const site = {
  name: "bakki",
  title: "bakki · 岸",
  description: "bank 的个人网站：技术文章、全栈与 AI Agent 学习路线、面试准备、书架与项目。",
  author: "bank",
  github: "https://github.com/rh670892215",
  nav,
};
