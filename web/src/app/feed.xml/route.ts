import { site } from "@/config/site";
import { getAllPosts } from "@/features/blog/posts";

// RSS 2.0 订阅源。静态导出：构建期生成 out/feed.xml
export const dynamic = "force-static";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function GET() {
  const items = getAllPosts()
    .map((post) => {
      const url = `${site.url}/blog/${post.slug}`;
      return [
        "<item>",
        `<title>${esc(post.title)}</title>`,
        `<link>${url}</link>`,
        `<guid isPermaLink="true">${url}</guid>`,
        // 文章日期只有年月日，按北京时间当天零点计
        `<pubDate>${new Date(`${post.date}T00:00:00+08:00`).toUTCString()}</pubDate>`,
        post.summary ? `<description>${esc(post.summary)}</description>` : "",
        ...post.tags.map((tag) => `<category>${esc(tag)}</category>`),
        "</item>",
      ].join("");
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>${esc(site.title)}</title>
<link>${site.url}</link>
<description>${esc(site.description)}</description>
<language>zh-CN</language>
<atom:link href="${site.url}/feed.xml" rel="self" type="application/rss+xml"/>
${items}
</channel>
</rss>
`;
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
