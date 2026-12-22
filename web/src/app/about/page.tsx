import Link from "next/link";
import { ApiStatus } from "@/components/api-status";
import { ArrowUpRight } from "@/components/icons";
import { navIndex } from "@/components/nav";
import { PageHead, SectionHead } from "@/components/section-label";
import { pageMeta } from "@/config/meta";
import { site } from "@/config/site";
import { STACK } from "@/config/stack";
import { getAboutHtml } from "@/features/about/about";
import { getAllPosts } from "@/features/blog/posts";
import { projects } from "@/features/projects/projects";

export const metadata = pageMeta({ title: "关于", path: "/about" });

const REPO = `${site.github}/bakki`;

// 关于页：除了可选的个人介绍（content/about.md，由站主本人撰写），其余内容都从文章与项目数据自动统计。
export default async function AboutPage() {
  const posts = getAllPosts();
  const aboutHtml = await getAboutHtml();

  const tagCount = new Map<string, number>();
  for (const post of posts) for (const tag of post.tags) tagCount.set(tag, (tagCount.get(tag) ?? 0) + 1);
  const topics = [...tagCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10);
  const max = topics[0]?.[1] ?? 1;
  const since = posts.at(-1)?.date.slice(0, 4);

  const figures: [string, string][] = [
    [String(posts.length), "篇技术文章"],
    [String(projects.length), "个开源项目"],
    [since ?? "—", "年开始写作"],
    ["1", "台自建服务器"],
  ];

  return (
    <div className="shell">
      <PageHead index={navIndex("/about")} en="About" title="关于" lead={site.description} />

      {aboutHtml && (
        <section className="mt-14 md:mt-20">
          <SectionHead title="关于我" en="Bio" />
          <div className="prose mt-8 max-w-[44rem]" dangerouslySetInnerHTML={{ __html: aboutHtml }} />
        </section>
      )}

      <section className="mt-14 md:mt-20">
        <SectionHead title="数字" en="Figures" />
        <dl className="grid grid-cols-2 lg:grid-cols-4">
          {figures.map(([value, label]) => (
            <div key={label} className="border-b border-line py-8 pr-6">
              <dt className="text-[3.25rem] font-semibold leading-none tracking-tight md:text-7xl">{value}</dt>
              <dd className="mt-3 text-sm text-muted">{label}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="mt-20 grid gap-x-10 gap-y-20 md:mt-28 lg:grid-cols-12">
        <section className="lg:col-span-6">
          <SectionHead title="写得最多的方向" en="Topics" href="/blog" linkText="全部文章" />
          {/* 排名条：同一基线、同一颜色，数值写在条尾 */}
          <ul className="mt-4">
            {topics.map(([tag, n]) => (
              <li key={tag} className="grid grid-cols-[6.5rem_1fr_3rem] items-center gap-x-4 border-b border-line py-3">
                <span className="truncate">{tag}</span>
                <span className="block h-1.5">
                  <span className="block h-full min-w-1 rounded-r-full bg-ink" style={{ width: `${(n / max) * 100}%` }} />
                </span>
                <span className="text-right font-mono text-sm tabular-nums text-muted">{n} 篇</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="lg:col-span-5 lg:col-start-8">
          <SectionHead title="联系" en="Contact" />
          <ul className="mt-2">
            <li className="flex items-baseline justify-between gap-6 border-b border-line py-4">
              <span>GitHub</span>
              <a href={site.github} className="u-link inline-flex items-center gap-1.5 text-ink-2">
                rh670892215
                <ArrowUpRight />
              </a>
            </li>
            <li className="flex items-baseline justify-between gap-6 border-b border-line py-4">
              <span>RSS</span>
              <a href="/feed.xml" className="u-link text-ink-2">
                /feed.xml
              </a>
            </li>
            <li className="flex items-baseline justify-between gap-6 border-b border-line py-4">
              <span>本站状态</span>
              <span className="text-muted">
                <ApiStatus />
              </span>
            </li>
          </ul>
        </section>
      </div>

      <section className="mt-20 md:mt-28">
        <SectionHead title="关于本站" en="Colophon" />
        <div className="mt-10 grid gap-x-10 gap-y-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h3 className="display text-[2.5rem] leading-[1.25] md:text-5xl md:leading-[1.25]">
              这个网站本身，
              <br />
              也是一个作品。
            </h3>
            <p className="mt-6 max-w-md leading-7 text-muted">
              前端、后端、数据库、网关与发布流水线全部自建，运行在一台云服务器上。想知道每一层是怎么理解的，
              <Link href="/blog" className="u-link">
                博客
              </Link>
              里有对应的笔记；源码与完整的维护文档都在{" "}
              <a href={REPO} className="u-link">
                GitHub
              </a>
              。
            </p>
            <p className="mt-6 max-w-md text-sm leading-7 text-muted">
              字体：Newsreader、Hanken Grotesk 与 JetBrains Mono（均为开源字体，自托管）；中文使用系统字体。印章里的“岸”取自思源宋体。
            </p>
          </div>
          <dl className="border-t border-line lg:col-span-6 lg:col-start-7">
            {STACK.map(([k, v]) => (
              <div key={k} className="grid grid-cols-[3.5rem_1fr] gap-x-6 border-b border-line py-4">
                <dt className="pt-0.5 text-[0.8125rem] leading-6 text-subtle">{k}</dt>
                <dd className="leading-7 text-ink-2">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </div>
  );
}
