import Link from "next/link";
import { ApiStatusList } from "@/components/api-status";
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
    <div>
      <PageHead index={navIndex("/about")} en="About" title="关于" lead={site.description} />

      {aboutHtml && (
        <section className="band border-t border-line py-10">
          <SectionHead title="关于我" />
          <div className="prose mt-5" dangerouslySetInnerHTML={{ __html: aboutHtml }} />
        </section>
      )}

      <dl className="grid grid-cols-2 border-t border-line sm:grid-cols-4">
        {figures.map(([value, label], i) => (
          <div
            key={label}
            className={`border-line px-5 py-7 sm:px-8 ${i % 2 === 0 ? "border-r" : ""} ${i < 2 ? "border-b sm:border-b-0" : ""} ${
              i < 3 ? "sm:border-r" : "sm:border-r-0"
            }`}
          >
            <dt className="text-3xl font-semibold tracking-tight sm:text-4xl">{value}</dt>
            <dd className="mt-2 text-xs text-subtle">{label}</dd>
          </div>
        ))}
      </dl>

      <section className="band border-t border-line py-10">
        <SectionHead index="01" title="写得最多的方向" href="/blog" linkText="全部文章" />
        {/* 排名条：同一基线、同一颜色，数值写在条尾 */}
        <ul className="mt-4">
          {topics.map(([tag, n]) => (
            <li key={tag} className="grid grid-cols-[6rem_1fr_3rem] items-center gap-x-4 py-2">
              <span className="truncate text-[0.9375rem]">{tag}</span>
              <span className="block h-1.5">
                <span className="block h-full min-w-1 rounded-r-full bg-accent" style={{ width: `${(n / max) * 100}%` }} />
              </span>
              <span className="text-right text-xs tabular-nums text-subtle">{n} 篇</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="band border-t border-line py-10">
        <SectionHead index="02" title="联系" />
        <ul className="mt-3">
          {[
            { label: "GitHub", text: "rh670892215", href: site.github, external: true },
            { label: "RSS", text: "/feed.xml", href: "/feed.xml", external: false },
          ].map((row) => (
            <li key={row.label}>
              <a href={row.href} className="group -mx-3 flex items-baseline gap-3 rounded-lg px-3 py-2.5 transition-colors hover:bg-surface-2">
                <span className="text-[0.9375rem]">{row.label}</span>
                <span className="leader" aria-hidden />
                <span className="inline-flex items-center gap-1 text-sm text-muted transition-colors group-hover:text-accent-text">
                  {row.text}
                  {row.external && <ArrowUpRight />}
                </span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section className="band border-t border-line py-10">
        <SectionHead index="03" title="关于本站" />
        <p className="mt-5 leading-7 text-fg-2">
          这个网站本身也是一个作品：前端、后端、数据库、网关与发布流水线全部自建，运行在一台云服务器上。想知道每一层是怎么理解的，
          <Link href="/blog" className="u-link">
            博客
          </Link>
          里有对应的笔记；源码与完整的维护文档都在{" "}
          <a href={REPO} className="u-link">
            GitHub
          </a>
          。
        </p>
        <div className="card mt-5 px-5 py-4">
          <p className="mb-3 text-xs text-subtle">此刻的运行状态</p>
          <ApiStatusList />
        </div>
        <dl className="card mt-3 overflow-hidden text-sm">
          {STACK.map(([k, v]) => (
            <div key={k} className="grid grid-cols-[3.25rem_1fr] gap-x-4 border-t border-line px-5 py-3 first:border-t-0">
              <dt className="text-subtle">{k}</dt>
              <dd className="leading-6 text-fg-2">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-5 text-sm leading-7 text-muted">
          字体是 Geist 与 Geist Mono（开源，自托管），中文使用系统字体。设计参考了 innei.in、cali.so 与 antfu.me 这几个开源个人站。
        </p>
      </section>
    </div>
  );
}
