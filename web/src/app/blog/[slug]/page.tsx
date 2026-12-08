import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAllPosts, getPost } from "@/features/blog/posts";
import { Toc } from "@/features/blog/toc";

// 静态导出：所有文章在构建期生成，未知 slug 直接 404
export const dynamicParams = false;

export function generateStaticParams() {
  return getAllPosts().map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const post = getAllPosts().find((p) => p.slug === slug);
  return post ? { title: post.title, description: post.summary || undefined } : {};
}

export default async function PostPage({ params }: PageProps<"/blog/[slug]">) {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) notFound();

  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-12 lg:grid lg:grid-cols-[minmax(0,1fr)_14rem] lg:gap-12">
      <article className="min-w-0">
        <header className="mb-10 space-y-4">
          <Link href="/blog" className="text-sm text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100">
            ← 博客
          </Link>
          <h1 className="text-3xl font-semibold tracking-tight">{post.title}</h1>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-zinc-500">
            <time dateTime={post.date} className="font-mono">
              {post.date}
            </time>
            {post.tags.map((tag) => (
              <span key={tag} className="rounded bg-zinc-100 px-1.5 py-0.5 text-xs dark:bg-zinc-800">
                {tag}
              </span>
            ))}
          </p>
        </header>
        <div
          className="prose prose-zinc max-w-none dark:prose-invert"
          dangerouslySetInnerHTML={{ __html: post.html }}
        />
      </article>
      <aside className="hidden lg:block">
        <div className="sticky top-24 max-h-[calc(100vh-8rem)] overflow-y-auto">
          <Toc items={post.toc} />
        </div>
      </aside>
    </div>
  );
}
