import type { MetadataRoute } from "next";
import { navItems } from "@/components/nav";
import { site } from "@/config/site";
import { getAllPosts } from "@/features/blog/posts";
import { TRACK_IDS } from "@/features/learn/tracks";

// 静态导出：构建期生成 out/sitemap.xml
export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["", ...navItems().map((item) => item.href), ...TRACK_IDS.map((id) => `/learn/${id}`)];
  return [
    ...pages.map((path) => ({ url: `${site.url}${path}` })),
    ...getAllPosts().map((post) => ({ url: `${site.url}/blog/${post.slug}`, lastModified: post.date })),
  ];
}
