import Image from "next/image";
import Link from "next/link";
import { ApiStatus } from "@/components/api-status";
import { BookIcon, BoxIcon, CompassIcon, FileIcon, GitHubIcon, RssIcon } from "@/components/icons";
import { Legend, UnitTicks } from "@/components/progress";
import { SectionHead } from "@/components/section-label";
import { pageMeta } from "@/config/meta";
import { site } from "@/config/site";
import { STACK } from "@/config/stack";
import { PostRows } from "@/features/blog/post-rows";
import { getAllPosts } from "@/features/blog/posts";
import { getLearningNow, getPlan } from "@/features/learn/tracks";
import { countParts, countTotal, refTicks } from "@/features/learn/view";
import { projects } from "@/features/projects/projects";
import { getShelf } from "@/features/shelf/shelf";

export const metadata = pageMeta({ path: "/" });

const pad = (n: number) => String(n).padStart(2, "0");
const delay = (i: number) => ({ "--i": i }) as React.CSSProperties;

// 首页：头像与一句介绍 → 四格入口（带实时数字）→ 学习计划进度 → 最近文章 → 项目 → 本站说明。
// 所有数字都在构建期从内容文件统计，不手写。介绍语来自 site.tagline（内容由站主确认）。
export default function Home() {
  const posts = getAllPosts();
  const plan = getPlan();
  const learning = getLearningNow();
  const featured = projects.filter((p) => p.featured);

  const cells = [
    { href: "/blog", Icon: FileIcon, label: "博客", figure: `${posts.length} 篇文章` },
    { href: "/learn", Icon: CompassIcon, label: "学习", figure: `${plan.counts.done} / ${countTotal(plan.counts)} 个主题` },
    { href: "/projects", Icon: BoxIcon, label: "项目", figure: `${projects.length} 个项目` },
    { href: "/shelf", Icon: BookIcon, label: "书架", figure: `${getShelf().length} 本书与资料` },
  ];

  return (
    <div>
      <section className="band pb-12 pt-8 sm:pb-16 sm:pt-14">
        <div className="flex items-start justify-between gap-6">
          <div className="min-w-0">
            <h1 className="rise text-[2.25rem] font-semibold leading-[1.15] tracking-tight sm:text-5xl sm:leading-[1.1]">
              Hi, I&apos;m <span className="text-accent-text">{site.author}</span> <span className="wave">👋</span>
            </h1>
            {site.tagline && (
              <p className="rise mt-4 max-w-md text-lg leading-8 text-muted" style={delay(1)}>
                {site.tagline}。
              </p>
            )}
            <div className="rise mt-7 flex flex-wrap items-center gap-2" style={delay(2)}>
              <ApiStatus className="rounded-full border border-line bg-surface px-3 py-2" />
              {[
                { href: site.github, label: "GitHub", Icon: GitHubIcon },
                { href: "/feed.xml", label: "RSS 订阅", Icon: RssIcon },
              ].map(({ href, label, Icon }) => (
                <a
                  key={href}
                  href={href}
                  aria-label={label}
                  title={label}
                  className="grid h-9 w-9 place-items-center rounded-full border border-line bg-surface text-muted transition-colors hover:border-line-strong hover:text-fg"
                >
                  <Icon />
                </a>
              ))}
            </div>
          </div>
          <Image
            src={site.avatar}
            alt={`${site.author} 的头像`}
            width={224}
            height={224}
            priority
            className="rise h-20 w-20 shrink-0 rounded-full shadow-[0_8px_30px_-8px_rgb(0_0_0/0.3)] ring-1 ring-line sm:h-28 sm:w-28"
          />
        </div>
      </section>

      <section aria-label="站点入口" className="rise grid grid-cols-2 border-t border-line sm:grid-cols-4" style={delay(3)}>
        {cells.map(({ href, Icon, label, figure }, i) => (
          <Link
            key={href}
            href={href}
            className={`group flex flex-col items-center gap-1.5 border-line px-3 py-7 text-center transition-colors hover:bg-surface-2 ${
              i % 2 === 0 ? "border-r" : ""
            } ${i < 2 ? "border-b sm:border-b-0" : ""} ${i < 3 ? "sm:border-r" : "sm:border-r-0"}`}
          >
            <Icon className="mb-1 text-xl text-subtle transition-colors duration-300 group-hover:text-accent-text" />
            <span className="text-[0.9375rem] font-medium">{label}</span>
            <span className="text-xs text-subtle">{figure}</span>
          </Link>
        ))}
      </section>

      <section className="band border-t border-line py-10 sm:py-12">
        <SectionHead index="01" title="学习计划" href="/learn" linkText="完整计划" />
        <p className="mt-5 leading-7 text-fg-2">{plan.goal}</p>
        <Legend parts={countParts(plan.counts)} className="mt-4" />
        {learning.length > 0 && (
          <p className="mt-3 text-sm text-muted">
            正在学：
            {learning.map(({ name, ref }, i) => (
              <span key={`${ref.stage.id}-${name}`}>
                {i > 0 && "、"}
                <Link href={ref.href} className="u-link text-fg-2">
                  {name}
                </Link>
              </span>
            ))}
          </p>
        )}
        <ol className="mt-6">
          {plan.phases.map((phase, i) => (
            <li key={phase.title} className="border-t border-line py-3.5 first:border-t-0">
              <div className="flex items-baseline gap-3">
                <span className="meta w-5 shrink-0">{pad(i + 1)}</span>
                <h3 className="min-w-0 flex-1 text-[0.9375rem]">{phase.title}</h3>
                <span className="meta shrink-0">
                  {phase.counts.done} / {countTotal(phase.counts)}
                </span>
              </div>
              <UnitTicks
                groups={refTicks(phase.stages)}
                label={`${phase.title}：${countParts(phase.counts)
                  .map((p) => `${p.label} ${p.value}`)
                  .join("，")}`}
                className="mt-2.5 pl-8"
              />
            </li>
          ))}
        </ol>
      </section>

      <section className="band border-t border-line py-10 sm:py-12">
        <SectionHead index="02" title="最近文章" href="/blog" linkText={`全部 ${posts.length} 篇`} />
        <PostRows posts={posts.slice(0, 6)} className="mt-4" />
      </section>

      <section className="band border-t border-line py-10 sm:py-12">
        <SectionHead index="03" title="从零实现" href="/projects" linkText="全部项目" />
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {featured.map((project) => (
            <Link
              key={project.slug}
              href={`/projects#${project.slug}`}
              className="card group block p-5 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-[0_12px_32px_-16px_rgb(0_0_0/0.25)]"
            >
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="font-semibold tracking-tight transition-colors group-hover:text-accent-text">{project.name}</h3>
                <span className="shrink-0 text-xs text-subtle">{project.kind}</span>
              </div>
              <p className="mt-2 text-sm leading-6 text-muted">{project.summary}</p>
              <p className="mt-4 text-xs text-subtle">{project.size}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="band border-t border-line py-10 sm:py-12">
        <SectionHead index="04" title="关于本站" href="/about" linkText="了解更多" />
        <p className="mt-5 leading-7 text-fg-2">
          这个网站本身也是一个作品：前端、后端、数据库、网关与发布流水线全部自建，运行在一台云服务器上。页面顶部那个状态，就是它此刻的真实运行情况。
        </p>
        <dl className="card mt-5 overflow-hidden text-sm">
          {STACK.map(([k, v]) => (
            <div key={k} className="grid grid-cols-[3.25rem_1fr] gap-x-4 border-t border-line px-5 py-3 first:border-t-0">
              <dt className="text-subtle">{k}</dt>
              <dd className="leading-6 text-fg-2">{v}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
