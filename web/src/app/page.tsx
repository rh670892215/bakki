import Link from "next/link";
import { HeroShore } from "@/components/hero-shore";
import { ArrowRight } from "@/components/icons";
import { navItems } from "@/components/nav";
import { Legend, UnitTicks } from "@/components/progress";
import { SectionHead } from "@/components/section-label";
import { pageMeta } from "@/config/meta";
import { STACK } from "@/config/stack";
import { PostGrid } from "@/features/blog/post-grid";
import { getAllPosts } from "@/features/blog/posts";
import { getInterview, interviewPublished } from "@/features/interview/interview";
import { getLearningNow, getPlan } from "@/features/learn/tracks";
import { countParts, countTotal, refTicks } from "@/features/learn/view";
import { projects } from "@/features/projects/projects";
import { getShelf } from "@/features/shelf/shelf";

export const metadata = pageMeta({ path: "/" });

const pad = (n: number) => String(n).padStart(2, "0");

// 首页是一页"目录"：主视觉之后，依次是带实时数字的分区索引、学习计划的进度、近期文章、项目与本站的技术说明。
// 所有数字都在构建期从内容文件统计，不手写。
export default function Home() {
  const posts = getAllPosts();
  const plan = getPlan();
  const learning = getLearningNow();
  const featured = projects.filter((p) => p.featured);
  const questions = interviewPublished() ? Object.values(getInterview().counts).reduce((a, b) => a + b, 0) : 0;

  const figures: Record<string, string> = {
    "/blog": `${posts.length} 篇`,
    "/learn": `${plan.counts.done} / ${countTotal(plan.counts)} 主题`,
    "/interview": `${questions} 题`,
    "/shelf": `${getShelf().length} 项`,
    "/projects": `${projects.length} 个`,
  };

  return (
    <div>
      <HeroShore since={posts.at(-1)?.date.slice(0, 4)} />

      <section className="reveal shell mt-24 md:mt-36">
        <SectionHead title="目录" en="Index" />
        <ul>
          {navItems().map((item, i) => (
            <li key={item.href} className="border-b border-line">
              <Link
                href={item.href}
                className="group grid grid-cols-[2.25rem_1fr_auto] items-baseline gap-x-4 py-6 md:grid-cols-12 md:gap-x-10 md:py-8"
              >
                <span className="eyebrow transition-colors duration-300 group-hover:text-seal md:col-span-1">{pad(i + 1)}</span>
                <span className="display text-[2.6rem] transition-transform duration-500 ease-swift group-hover:translate-x-3 md:col-span-4 md:text-6xl lg:text-[4.5rem]">
                  {item.label}
                </span>
                <span className="col-span-2 col-start-2 row-start-2 mt-1.5 text-sm leading-6 text-muted md:col-span-5 md:col-start-auto md:row-start-auto md:mt-0 md:text-base">
                  {item.desc}
                </span>
                <span className="col-start-3 row-start-1 flex items-center justify-end gap-3 font-mono text-sm tabular-nums text-ink-2 md:col-span-2 md:col-start-auto md:row-start-auto">
                  {figures[item.href]}
                  <ArrowRight className="text-subtle transition-all duration-300 ease-swift group-hover:translate-x-1 group-hover:text-seal" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="reveal shell mt-24 md:mt-36">
        <SectionHead title="学习计划" en="Roadmap" href="/learn" linkText="完整计划" />
        <div className="mt-10 grid gap-x-10 gap-y-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="font-serif text-[1.4rem] leading-[1.7] text-ink md:text-2xl md:leading-[1.7]">{plan.goal}</p>
            <Legend parts={countParts(plan.counts)} className="mt-8" />
            {learning.length > 0 && (
              <div className="mt-8 border-t border-line pt-5">
                <p className="eyebrow">正在学</p>
                <ul className="mt-2 space-y-1">
                  {learning.map(({ name, ref }) => (
                    <li key={`${ref.stage.id}-${name}`}>
                      <Link href={ref.href} className="u-link text-ink-2">
                        {name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <ol className="border-t border-line lg:col-span-7 lg:col-start-6">
            {plan.phases.map((phase, i) => (
              <li key={phase.title} className="grid grid-cols-[2.25rem_1fr] gap-x-4 border-b border-line py-5 md:gap-x-6">
                <span className="eyebrow pt-1">{pad(i + 1)}</span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                    <h3 className="font-medium">{phase.title}</h3>
                    <p className="font-mono text-xs tabular-nums text-subtle">
                      {phase.weeks} · {phase.counts.done} / {countTotal(phase.counts)}
                    </p>
                  </div>
                  <UnitTicks
                    groups={refTicks(phase.stages)}
                    label={`${phase.title}：${countParts(phase.counts)
                      .map((p) => `${p.label} ${p.value}`)
                      .join("，")}`}
                    className="mt-3.5"
                  />
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="reveal shell mt-24 md:mt-36">
        <SectionHead title="近期文章" en="Writing" href="/blog" linkText={`全部 ${posts.length} 篇`} />
        <PostGrid posts={posts.slice(0, 6)} />
      </section>

      <section className="reveal shell mt-24 md:mt-36">
        <SectionHead title="从零实现" en="Work" href="/projects" linkText="全部项目" />
        <ul>
          {featured.map((project, i) => (
            <li key={project.slug} className="border-b border-line">
              <Link
                href={`/projects#${project.slug}`}
                className="group grid grid-cols-[2.25rem_1fr] items-baseline gap-x-4 gap-y-1.5 py-6 md:grid-cols-12 md:gap-x-10 md:py-7"
              >
                <span className="eyebrow transition-colors duration-300 group-hover:text-seal md:col-span-1">{pad(i + 1)}</span>
                <span className="display text-3xl transition-transform duration-500 ease-swift group-hover:translate-x-2 md:col-span-3 md:text-4xl">
                  {project.name}
                </span>
                <span className="col-start-2 text-sm text-subtle md:col-span-2 md:col-start-auto">{project.kind}</span>
                <span className="col-start-2 leading-7 text-muted md:col-span-4 md:col-start-auto">{project.summary}</span>
                <span className="col-start-2 font-mono text-xs text-subtle md:col-span-2 md:col-start-auto md:text-right">{project.size}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="reveal shell mt-24 md:mt-36">
        <SectionHead title="关于本站" en="Colophon" href="/about" linkText="了解更多" />
        <div className="mt-10 grid gap-x-10 gap-y-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h3 className="display text-[2.5rem] leading-[1.25] md:text-5xl md:leading-[1.25]">
              这个网站本身，
              <br />
              也是一个作品。
            </h3>
            <p className="mt-6 max-w-md leading-7 text-muted">
              前端、后端、数据库、网关与发布流水线全部自建，运行在一台云服务器上。页面顶部那组状态，就是它此刻的真实运行情况。
            </p>
          </div>
          <dl className="border-t border-line lg:col-span-6 lg:col-start-7">
            {STACK.map(([k, v]) => (
              <div key={k} className="grid grid-cols-[3.5rem_1fr] gap-x-6 border-b border-line py-4">
                <dt className="eyebrow pt-1 normal-case tracking-normal">{k}</dt>
                <dd className="leading-7 text-ink-2">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </div>
  );
}
