import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import type { Metadata, Viewport } from "next";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { THEME_SCRIPT } from "@/components/theme-script";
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

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbfbfa" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0b0c" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning：下面的内联脚本会在 React 接管前给 <html> 加上 dark 类
    <html lang="zh-CN" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-full">
        {/* 顶部一层很淡的强调色光晕 */}
        <div
          aria-hidden
          className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-[30rem] bg-[radial-gradient(56rem_22rem_at_50%_-6rem,var(--glow),transparent)]"
        />
        <SiteHeader />
        <div className="frame flex min-h-screen flex-col pt-[4.5rem] sm:pt-20">
          <main className="site-main flex flex-1 flex-col">{children}</main>
          <SiteFooter />
        </div>
      </body>
    </html>
  );
}
