import type { Metadata } from "next";
import Link from "next/link";
import { ApiStatus } from "@/components/api-status";
import { SectionLabel } from "@/components/section-label";
import { site } from "@/config/site";
import { getAllPosts } from "@/features/blog/posts";
import { projects } from "@/features/projects/projects";

export const metadata: Metadata = { title: "关于" };

export default function AboutPage() {
  const posts = getAllPosts();
  const tagCount = new Map<string, number>();
  for (const post of posts) for (const tag of post.tags) tagCount.set(tag, (tagCount.get(tag) ?? 0) + 1);
  const topics = [...tagCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10);
  const since = posts.at(-1)?.date.slice(0, 4);

  return (
    <div className="mx-auto w-full max-w-[1280px] px-6 pt-10 md:px-10 md:pt-16">
      <h1 className="max-w-[60rem] text-[2rem] leading-[1.3] tracking-tight md:text-[3.1rem] md:leading-[1.22]">
        <span className="font-semibold">bank，后端工程师。</span>
        <span className="font-serif text-ink-2">
          主要写 Go，关心系统在压力下如何保持正确与稳定，也喜欢把基础设施拆开、再亲手装回去。
        </span>
      </h1>

      <div className="mt-16 grid gap-16 md:grid-cols-2">
        <section>
          <SectionLabel title="关注的方向" />
          <ul className="divide-y divide-line border-b border-line">
            {topics.map(([tag, n]) => (
              <li key={tag} className="flex items-baseline justify-between py-3">
                <span>{tag}</span>
                <span className="font-mono text-sm text-subtle">{n} 篇</span>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <SectionLabel title="数字" />
          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl bg-line">
            {[
              [String(posts.length), "篇技术文章"],
              [String(projects.length), "个开源项目"],
              [since ?? "—", "年开始写作"],
              ["1", "台自建服务器"],
            ].map(([value, label]) => (
              <div key={label} className="bg-card p-6">
                <dt className="font-serif text-5xl">{value}</dt>
                <dd className="mt-2 text-sm text-muted">{label}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-12">
            <SectionLabel title="联系" />
            <ul className="divide-y divide-line border-b border-line">
              <li className="flex items-baseline justify-between py-3">
                <span>GitHub</span>
                <a href={site.github} className="text-muted hover:text-ink">
                  rh670892215 ↗
                </a>
              </li>
              <li className="flex items-baseline justify-between py-3">
                <span>本站状态</span>
                <span className="text-muted">
                  <ApiStatus />
                </span>
              </li>
            </ul>
            <p className="mt-6 text-sm text-muted">
              想看看这个网站是怎么搭起来的？首页底部有完整的技术栈，<Link href="/blog" className="underline decoration-clay underline-offset-4">博客</Link>里有我对每一层技术的理解。
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
