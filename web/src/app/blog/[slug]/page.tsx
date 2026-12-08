import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Meta } from "@/components/section-label";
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
    <div className="mx-auto w-full max-w-[1280px] px-6 pt-8 md:px-10 md:pt-14">
      <Link href="/blog" className="text-sm text-muted transition-colors hover:text-ink">
        ← 博客
      </Link>

      <header className="mb-12 mt-8 max-w-4xl space-y-6">
        <Meta tag={post.tags[0]}>
          <time dateTime={post.date}>{post.date}</time>
          {post.tags.slice(1).map((tag) => (
            <span key={tag}>· {tag}</span>
          ))}
        </Meta>
        <h1 className="text-[2.2rem] font-semibold leading-tight tracking-tight md:text-[3.2rem]">{post.title}</h1>
        {post.summary && (
          <p className="font-serif text-xl leading-relaxed text-ink-2 md:text-[1.4rem]">{post.summary}</p>
        )}
      </header>

      <div className="border-t border-line-strong pt-10 lg:grid lg:grid-cols-[minmax(0,1fr)_15rem] lg:gap-16">
        <article className="min-w-0">
          <div className="prose max-w-[46rem]" dangerouslySetInnerHTML={{ __html: post.html }} />
        </article>
        <aside className="hidden lg:block">
          <div className="sticky top-8 max-h-[calc(100vh-4rem)] overflow-y-auto pb-8">
            <Toc items={post.toc} />
          </div>
        </aside>
      </div>
    </div>
  );
}
