import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "@/components/icons";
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
  const hasRefs = refs.topics.length + refs.projects.length + refs.books.length > 0;

  return (
    <div>
      <div className="read-progress fixed inset-x-0 top-0 z-20 h-0.5 bg-seal" aria-hidden />

      <div className="shell pt-8 md:pt-14">
        <Link href="/blog" className="group inline-flex items-center gap-2 text-sm text-muted transition-colors hover:text-ink">
          <ArrowRight className="rotate-180 transition-transform duration-300 ease-swift group-hover:-translate-x-1" />
          博客
        </Link>

        <header className="mt-10 max-w-[58rem] md:mt-14">
          <p className="eyebrow flex flex-wrap gap-x-5 gap-y-1">
            <time dateTime={post.date} className="text-seal">
              {post.date}
            </time>
            {post.tags.map((tag) => (
              <span key={tag}>{tag}</span>
            ))}
            <span>约 {post.minutes} 分钟</span>
          </p>
          <h1 className="display mt-6 text-[clamp(2.4rem,6vw,4.5rem)] leading-[1.14]">{post.title}</h1>
          {post.summary && <p className="mt-7 max-w-3xl font-serif text-xl leading-[1.7] text-ink-2 md:text-[1.375rem]">{post.summary}</p>}
        </header>

        <div className="mt-12 border-t border-ink pt-10 md:mt-16 md:pt-14 lg:grid lg:grid-cols-12 lg:gap-x-10">
          <article className="min-w-0 lg:col-span-8">
            <div id="post-body" className="prose max-w-[46rem]" dangerouslySetInnerHTML={{ __html: post.html }} />
            <PostEnhancer targetId="post-body" />
          </article>

          <aside className="hidden lg:col-span-3 lg:col-start-10 lg:block">
            <div className="sticky top-8 max-h-[calc(100vh-4rem)] space-y-10 overflow-y-auto pb-8">
              <Toc items={post.toc} />
            </div>
          </aside>
        </div>

        {hasRefs && (
          <section className="mt-20 border-t border-ink pt-4 md:mt-28">
            <h2 className="flex items-baseline gap-3">
              <span className="font-semibold">这篇笔记的位置</span>
              <span className="eyebrow">Context</span>
            </h2>
            <ul className="mt-2">
              {refs.topics.map((ref) => (
                <li key={`${ref.href}-${ref.topic}`} className="border-b border-line">
                  <Link href={ref.href} className="group grid gap-x-10 gap-y-1 py-4 md:grid-cols-12 md:items-baseline">
                    <span className="eyebrow md:col-span-2">学习路线</span>
                    <span className="md:col-span-8">
                      <span className="text-muted">
                        {ref.track} · {ref.stage} ·{" "}
                      </span>
                      <span className="decoration-seal decoration-1 underline-offset-[0.25em] group-hover:underline">{ref.topic}</span>
                    </span>
                    <ArrowRight className="hidden justify-self-end text-subtle transition-all duration-300 ease-swift group-hover:translate-x-1 group-hover:text-seal md:col-span-2 md:block" />
                  </Link>
                </li>
              ))}
              {refs.projects.map((project) => (
                <li key={project.slug} className="border-b border-line">
                  <Link href={`/projects#${project.slug}`} className="group grid gap-x-10 gap-y-1 py-4 md:grid-cols-12 md:items-baseline">
                    <span className="eyebrow md:col-span-2">对应项目</span>
                    <span className="md:col-span-8">
                      <span className="decoration-seal decoration-1 underline-offset-[0.25em] group-hover:underline">{project.name}</span>
                      <span className="text-muted"> · {project.kind}</span>
                    </span>
                    <ArrowRight className="hidden justify-self-end text-subtle transition-all duration-300 ease-swift group-hover:translate-x-1 group-hover:text-seal md:col-span-2 md:block" />
                  </Link>
                </li>
              ))}
              {refs.books.map((book) => (
                <li key={book.id} className="border-b border-line">
                  <Link href={`/shelf#${book.id}`} className="group grid gap-x-10 gap-y-1 py-4 md:grid-cols-12 md:items-baseline">
                    <span className="eyebrow md:col-span-2">书架</span>
                    <span className="md:col-span-8">
                      <span className="decoration-seal decoration-1 underline-offset-[0.25em] group-hover:underline">{book.title}</span>
                      <span className="text-muted"> · {book.author}</span>
                    </span>
                    <ArrowRight className="hidden justify-self-end text-subtle transition-all duration-300 ease-swift group-hover:translate-x-1 group-hover:text-seal md:col-span-2 md:block" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <nav aria-label="上一篇与下一篇" className="mt-20 grid border-t border-ink md:mt-28 md:grid-cols-2">
          {[
            { label: "较新一篇", post: newer },
            { label: "较早一篇", post: older },
          ].map(({ label, post: p }, i) => (
            <div key={label} className={`border-b border-line py-7 ${i === 0 ? "md:border-r md:pr-10" : "md:pl-10"}`}>
              <p className="eyebrow">{label}</p>
              {p ? (
                <Link href={`/blog/${p.slug}`} className="group mt-3 block">
                  <span className="text-xl font-medium leading-snug tracking-tight decoration-seal decoration-1 underline-offset-[0.25em] group-hover:underline">
                    {p.title}
                  </span>
                  <span className="mt-1.5 block font-mono text-xs text-subtle">{p.date}</span>
                </Link>
              ) : (
                <p className="mt-3 text-muted">没有了。</p>
              )}
            </div>
          ))}
        </nav>

      </div>
    </div>
  );
}
