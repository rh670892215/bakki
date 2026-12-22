import type { Metadata } from "next";
import { site } from "./site";

// 页面元数据：统一生成标题、描述、canonical 与分享卡片字段。每个页面都用它，不要手写 openGraph。
//
// 原因：Next 的 metadata 是浅合并——页面一旦声明了 openGraph，就会整体覆盖布局里的 openGraph，
// 站点名、分享图这些公共字段随之丢失；og:url 也不会从 canonical 自动推导。所以公共字段在这里一并带上。
export function pageMeta({
  title,
  description = site.description,
  path,
  article,
}: {
  title?: string; // 不传则用站点标题（首页）
  description?: string;
  path: string; // 站内路径，例如 "/blog/go-gmp"
  article?: { publishedTime: string; tags: string[] };
}): Metadata {
  return {
    ...(title && { title }),
    description,
    alternates: { canonical: path },
    openGraph: {
      type: article ? "article" : "website",
      siteName: site.title,
      locale: "zh_CN",
      url: path,
      title: title ?? site.title,
      description,
      images: [{ url: "/opengraph-image.png", width: 1200, height: 630, alt: `${site.title} —— ${site.author} 的个人网站` }],
      ...article,
    },
  };
}
