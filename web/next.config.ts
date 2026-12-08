import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

// 生产：静态导出（out/），由 Caddy 托管静态文件并把 /api/* 反代给 Go 服务。
// 开发：不导出，借 rewrites 把 /api/* 转给本地 Go 服务，前后端始终同源，无需 CORS。
//
// 注意：Cache Components / Partial Prefetching 目前不支持静态导出（见
// node_modules/next/dist/docs/app/guides/static-exports.md），因此不开启。
const nextConfig: NextConfig = {
  output: isDev ? undefined : "export",
  images: { unoptimized: true },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  ...(isDev && {
    async rewrites() {
      const api = process.env.API_ORIGIN ?? "http://localhost:8080";
      return [{ source: "/api/:path*", destination: `${api}/api/:path*` }];
    },
  }),
};

export default nextConfig;
