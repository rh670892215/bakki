import { buildSearchIndex } from "@/features/search";

// 静态导出：构建期生成 out/search-index.json（Next 16 的静态导出支持 force-static 的 GET 路由）
export const dynamic = "force-static";

export function GET() {
  return Response.json(buildSearchIndex());
}
