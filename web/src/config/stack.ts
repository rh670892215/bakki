// 本站的技术栈说明：首页与关于页共用。改动架构后请同步更新（事实以 docs/architecture.md 为准）。
export const STACK: [string, string][] = [
  ["前端", "Next.js 16 · React 19 · TypeScript · Tailwind CSS，构建期静态导出"],
  ["后端", "Go 1.27 标准库 net/http · pgx · goose 迁移 · 结构化日志"],
  ["数据", "PostgreSQL 17，每日备份"],
  ["网关", "Caddy：静态托管、反向代理、自动 HTTPS、zstd 压缩"],
  ["发布", "GitHub Actions 检查 → 增量送达 → 服务器构建 → 健康检查，失败自动回滚"],
  ["运行", "Docker Compose · 腾讯云北京 2C4G · Ubuntu 26.04"],
];

// 技术名的短列表（首页"关于本站"里的两栏小列表）。与上面的 STACK 保持一致。
export const TECH = ["Next.js 16", "React 19", "TypeScript", "Tailwind CSS", "Go 1.27", "PostgreSQL 17", "Caddy", "Docker Compose", "GitHub Actions"];
