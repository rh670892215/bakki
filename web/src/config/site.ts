// 全站配置。新增一个模块 = 在 src/app 下新建路由目录 + 在 nav 里登记一项。
export const site = {
  name: "bakki · 岸",
  description: "bank 的个人网站：博客、项目与实验。",
  author: "bank",
  github: "https://github.com/rh670892215",
  nav: [{ href: "/blog", label: "博客" }],
} as const;
