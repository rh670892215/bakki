import type { Metadata } from "next";
import { PostList } from "@/features/blog/post-list";
import { getAllPosts } from "@/features/blog/posts";

export const metadata: Metadata = { title: "博客" };

export default function BlogIndex() {
  const posts = getAllPosts();
  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-16">
      <header className="mb-10 space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">博客</h1>
        <p className="text-sm text-zinc-500">共 {posts.length} 篇</p>
      </header>
      <PostList posts={posts} />
    </div>
  );
}
