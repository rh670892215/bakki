import type { Metadata } from "next";
import { BlogExplorer } from "@/features/blog/blog-explorer";
import { getAllPosts } from "@/features/blog/posts";

export const metadata: Metadata = { title: "博客" };

export default function BlogIndex() {
  const posts = getAllPosts();
  return (
    <div className="mx-auto w-full max-w-[1280px] px-6 pt-10 md:px-10 md:pt-16">
      <header className="mb-12 grid gap-6 md:grid-cols-[1fr_1.2fr] md:items-end">
        <h1 className="text-5xl font-semibold tracking-tight md:text-7xl">博客</h1>
        <p className="font-serif text-xl leading-relaxed text-ink-2 md:text-2xl">
          Go 语言原理、分布式系统、数据库与中间件，以及工程实践中的思考。
        </p>
      </header>
      <BlogExplorer posts={posts} />
    </div>
  );
}
