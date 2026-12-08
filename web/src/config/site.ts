// 全站配置。新增一个模块 = 在 src/app 下新建路由目录 + 在 nav 里登记一项。
export const site = {
  name: "bakki",
  title: "bakki · 岸",
  description: "bank 的个人网站：用 Go 构建后端系统，记录系统原理、从零实现的项目与工程实践。",
  author: "bank",
  github: "https://github.com/rh670892215",
  nav: [
    { href: "/blog", label: "博客" },
    { href: "/projects", label: "项目" },
    { href: "/about", label: "关于" },
  ],
} as const;
