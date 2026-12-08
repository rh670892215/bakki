import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "bakki · 岸",
  description: "bank 的个人网站：博客、项目与实验。",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="zh-CN" className="h-full antialiased">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
