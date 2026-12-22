import "@fontsource-variable/hanken-grotesk";
import "@fontsource-variable/jetbrains-mono";
// Newsreader 带光学尺寸轴（opsz）：大字号自动换用更纤细的字形，标题才有"印刷品"的质感
import "@fontsource-variable/newsreader/opsz.css";
import "@fontsource-variable/newsreader/opsz-italic.css";
import type { Metadata } from "next";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { site } from "@/config/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.title, template: `%s · ${site.title}` },
  description: site.description,
  authors: [{ name: site.author, url: site.github }],
  alternates: { types: { "application/rss+xml": [{ url: "/feed.xml", title: `${site.title} 的文章` }] } },
  // 各页面用 pageMeta() 声明自己的 canonical 与分享卡片字段（见 src/config/meta.ts）
  openGraph: { type: "website", siteName: site.title, locale: "zh_CN" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="zh-CN" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <SiteHeader />
        <main className="site-main flex flex-1 flex-col">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
