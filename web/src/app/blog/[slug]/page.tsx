import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "@/components/icons";
import { ScrollSpy } from "@/components/scroll-spy";
import { SectionHead } from "@/components/section-label";
import { pageMeta } from "@/config/meta";
import { PostEnhancer } from "@/features/blog/post-enhancer";
import { getAllPosts, getPost } from "@/features/blog/posts";
import { getPostRefs } from "@/features/blog/refs";

const step = (i: number) => ({ "--i": i, "--t": "150ms" }) as React.CSSProperties;

// 静态导出：所有文章在构建期生成，未知 slug 直接 404
export const dynamicParams = false;

export function generateStaticParams() {
  return getAllPosts().map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const post = getAllPosts().find((p) => p.slug === slug);
  if (!post) return {};
  return pageMeta({
    title: post.title,
    description: post.summary || undefined,
    path: `/blog/${post.slug}`,
    article: { publishedTime: post.date, tags: post.tags },
  });
}

export default async function PostPage({ params }: PageProps<"/blog/[slug]">) {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) notFound();

  const all = getAllPosts(); // 新 → 旧
  const at = all.findIndex((p) => p.slug === slug);
  const newer = at > 0 ? all[at - 1] : undefined;
  const older = at >= 0 && at < all.length - 1 ? all[at + 1] : undefined;
  const refs = getPostRefs(slug);
  const context = [
    ...refs.topics.map((r) => ({ key: `${r.href}-${r.topic}`, href: r.href, kind: "学习路线", main: r.topic, sub: `${r.track} · ${r.stage}` })),
    ...refs.projects.map((p) => ({ key: p.slug, href: `/projects#${p.slug}`, kind: "对应项目", main: p.name, sub: p.kind })),
    ...refs.books.map((b) => ({ key: b.id, href: `/shelf#${b.id}`, kind: "书架", main: b.title, sub: b.author })),
  ];

  return (
    <div className="shell">
      <div className="read-progress fixed inset-x-0 top-0 z-50 h-0.5 bg-accent-text" aria-hidden />

      <div className="wrap page-top">
        <header>
          <Link href="/blog" className="eyebrow fade-up group inline-flex items-center gap-2.5 font-semibold tracking-[0.1em]" style={step(0)}>
            <ArrowRight className="rotate-180 transition-transform duration-300 ease-swift group-hover:-translate-x-1" />
            全部文章
          </Link>
          <h1 className="medium-heading fade-up mt-8 max-w-4xl" style={step(1)}>
            {post.title}
          </h1>
          <p className="eyebrow fade-up mt-6 flex flex-wrap gap-x-3 gap-y-1" style={step(2)}>
            <time dateTime={post.date}>{post.date}</time>
            <span aria-hidden>—</span>
            <span>约 {post.minutes} 分钟</span>
            {post.tags.map((tag) => (
              <span key={tag} className="text-subtle">
                #{tag}
              </span>
            ))}
          </p>
          {post.summary && (
            <p className="fade-up mt-6 max-w-3xl text-lg leading-8 text-muted" style={step(3)}>
              {post.summary}
            </p>
          )}
        </header>

        <div className="fade-up mt-14 grid gap-x-16 lg:grid-cols-[minmax(0,1fr)_14rem]" style={step(4)}>
          <article className="min-w-0">
            <div id="post-body" className="prose" dangerouslySetInnerHTML={{ __html: post.html }} />
            <PostEnhancer targetId="post-body" />
          </article>
          {/* 目录：宽屏时固定在正文右侧 */}
          <aside className="hidden lg:block">
            <div className="sticky top-28 max-h-[calc(100vh-9rem)] overflow-y-auto">
              <ScrollSpy items={post.toc} label="目录" title="目录" />
            </div>
          </aside>
        </div>

        {context.length > 0 && (
          <section className="mt-24">
            <SectionHead title="这篇笔记的位置" />
            <ul className="border-t border-line">
              {context.map((item) => (
                <li key={item.key} data-reveal>
                  <Link href={item.href} className="row group -mx-4 grid grid-cols-1 items-baseline gap-x-8 gap-y-1 border-b border-line px-4 py-4 md:mx-0 md:grid-cols-[6.5rem_minmax(0,1fr)_auto]">
                    <span className="font-mono text-[0.8125rem] text-accent-text">{item.kind}</span>
                    <span className="min-w-0 text-[1.0625rem] transition-colors duration-250 group-hover:text-accent-text">{item.main}</span>
                    <span className="meta truncate md:max-w-80 md:text-right">{item.sub}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <nav aria-label="上一篇与下一篇" className="mt-24 grid gap-4 pb-10 sm:grid-cols-2">
          {[
            { label: "较新一篇", post: newer },
            { label: "较早一篇", post: older },
          ].map(({ label, post: p }) => (
            <div key={label} data-reveal>
              {p ? (
                <div className="tile">
                  <span className="eyebrow">{label}</span>
                  <span className="tile-title mt-3 block text-lg font-medium leading-snug">
                    <Link href={`/blog/${p.slug}`}>{p.title}</Link>
                  </span>
                  <span className="meta mt-auto block pt-5">{p.date}</span>
                </div>
              ) : (
                <div className="flex h-full flex-col rounded-md border border-dashed border-line px-7 py-8">
                  <span className="eyebrow">{label}</span>
                  <span className="mt-3 block text-muted">没有了</span>
                </div>
              )}
            </div>
          ))}
        </nav>
      </div>
    </div>
  );
}
