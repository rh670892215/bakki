// 全站配置。新增一个模块 = 在 src/app 下新建路由目录 + 在 nav 里登记一项。
export type NavItem = { href: string; label: string; match?: string[] };

const nav: NavItem[] = [
  { href: "/blog", label: "博客" },
  { href: "/learn/backend", label: "技术学习", match: ["/learn/backend", "/learn/frontend"] },
  { href: "/learn/ai", label: "AI 学习" },
  { href: "/shelf", label: "书架" },
  { href: "/projects", label: "项目" },
  { href: "/about", label: "关于" },
];

export const site = {
  name: "bakki",
  title: "bakki · 岸",
  description: "bank 的个人网站：技术文章、学习路线、书架与项目。",
  author: "bank",
  github: "https://github.com/rh670892215",
  nav,
};
