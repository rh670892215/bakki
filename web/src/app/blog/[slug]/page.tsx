import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "@/components/icons";
import { SectionHead } from "@/components/section-label";
import { pageMeta } from "@/config/meta";
import { PostEnhancer } from "@/features/blog/post-enhancer";
import { getAllPosts, getPost } from "@/features/blog/posts";
import { getPostRefs } from "@/features/blog/refs";
import { Toc } from "@/features/blog/toc";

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
    <div>
      <div className="read-progress fixed inset-x-0 top-0 z-50 h-0.5 bg-accent" aria-hidden />

      <header className="band rise pb-10 pt-8 sm:pt-12">
        <Link href="/blog" className="group inline-flex items-center gap-1.5 text-sm text-subtle transition-colors hover:text-fg">
          <ArrowRight className="rotate-180 transition-transform duration-300 ease-swift group-hover:-translate-x-0.5" />
          博客
        </Link>
        <h1 className="mt-6 text-3xl font-semibold leading-tight tracking-tight sm:text-[2.5rem] sm:leading-[1.2]">{post.title}</h1>
        <p className="meta mt-5 flex flex-wrap gap-x-3 gap-y-1">
          <time dateTime={post.date}>{post.date}</time>
          <span>·</span>
          <span className="font-sans">约 {post.minutes} 分钟</span>
          {post.tags.map((tag) => (
            <span key={tag} className="rounded-full border border-line px-2 font-sans">
              {tag}
            </span>
          ))}
        </p>
        {post.summary && <p className="mt-5 leading-7 text-muted">{post.summary}</p>}
      </header>

      <article className="band border-t border-line py-10 sm:py-12">
        <div id="post-body" className="prose" dangerouslySetInnerHTML={{ __html: post.html }} />
        <PostEnhancer targetId="post-body" />
      </article>

      {/* 目录：宽屏时悬浮在主栏右侧的空白里 */}
      <aside className="fixed left-[calc(50%+25.5rem)] top-28 hidden max-h-[calc(100vh-9rem)] w-52 overflow-y-auto xl:block">
        <Toc items={post.toc} />
      </aside>

      {context.length > 0 && (
        <section className="band border-t border-line py-10">
          <SectionHead title="这篇笔记的位置" />
          <ul className="mt-4">
            {context.map((item) => (
              <li key={item.key}>
                <Link href={item.href} className="group -mx-3 flex items-baseline gap-3 rounded-lg px-3 py-2.5 transition-colors hover:bg-surface-2">
                  <span className="w-16 shrink-0 text-xs text-subtle">{item.kind}</span>
                  <span className="min-w-0 text-[0.9375rem] transition-colors group-hover:text-accent-text">{item.main}</span>
                  <span className="leader" aria-hidden />
                  <span className="hidden max-w-[45%] shrink-0 truncate text-sm text-subtle sm:block">{item.sub}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <nav aria-label="上一篇与下一篇" className="grid border-t border-line sm:grid-cols-2">
        {[
          { label: "较新一篇", post: newer },
          { label: "较早一篇", post: older },
        ].map(({ label, post: p }, i) => {
          const cell = `band py-7 ${i === 0 ? "border-b border-line sm:border-b-0 sm:border-r" : ""}`;
          return p ? (
            <Link key={label} href={`/blog/${p.slug}`} className={`group block transition-colors hover:bg-surface-2 ${cell}`}>
              <span className="text-xs text-subtle">{label}</span>
              <span className="mt-1.5 block font-medium leading-snug transition-colors group-hover:text-accent-text">{p.title}</span>
              <span className="meta mt-1.5 block">{p.date}</span>
            </Link>
          ) : (
            <div key={label} className={cell}>
              <span className="text-xs text-subtle">{label}</span>
              <span className="mt-1.5 block text-muted">没有了</span>
            </div>
          );
        })}
      </nav>
    </div>
  );
}
