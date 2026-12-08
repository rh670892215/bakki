import Link from "next/link";
import { PostList } from "@/features/blog/post-list";
import { getAllPosts } from "@/features/blog/posts";

export default function Home() {
  const posts = getAllPosts().slice(0, 5);
  return (
    <div className="mx-auto w-full max-w-5xl space-y-16 px-6 py-16">
      <section className="space-y-4">
        <h1 className="text-4xl font-semibold tracking-tight">bakki · 岸</h1>
        <p className="max-w-xl leading-7 text-zinc-600 dark:text-zinc-400">
          坐在岸边，记下流过的一切。这里是 bank 的个人网站：后端工程、系统原理，以及一些实验。
        </p>
      </section>

      <section>
        <div className="mb-6 flex items-baseline justify-between">
          <h2 className="text-lg font-medium">最近文章</h2>
          <Link href="/blog" className="text-sm text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100">
            全部文章 →
          </Link>
        </div>
        <PostList posts={posts} />
      </section>
    </div>
  );
}
