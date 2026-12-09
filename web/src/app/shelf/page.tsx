import type { Metadata } from "next";
import { getAllPosts, postExists } from "@/features/blog/posts";
import { getShelf } from "@/features/shelf/shelf";
import { ShelfExplorer } from "@/features/shelf/shelf-explorer";

export const metadata: Metadata = { title: "书架" };

export default function ShelfPage() {
  const items = getShelf();
  for (const it of items) {
    if (it.post && !postExists(it.post)) throw new Error(`shelf.yaml (${it.id}): unknown post "${it.post}"`);
  }
  const publishedPosts = getAllPosts().map((p) => p.slug);

  return (
    <div className="mx-auto w-full max-w-[1280px] px-6 pt-10 md:px-10 md:pt-16">
      <header className="mb-12 grid gap-6 md:grid-cols-[1fr_1.2fr] md:items-end">
        <h1 className="text-5xl font-semibold tracking-tight md:text-7xl">书架</h1>
        <p className="font-serif text-xl leading-relaxed text-ink-2 md:text-2xl">
          读过、在读和想读的书与学习资料。读过的大多附有读书笔记。
        </p>
      </header>
      <ShelfExplorer items={items} publishedPosts={publishedPosts} />
    </div>
  );
}
