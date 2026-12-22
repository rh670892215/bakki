import Image from "next/image";
import Link from "next/link";
import { ApiStatus } from "@/components/api-status";
import { DecoderText } from "@/components/decoder-text";
import { ArrowRight } from "@/components/icons";
import { Legend, SegmentedBar, UnitTicks } from "@/components/progress";
import { SectionHead } from "@/components/section-label";
import { Tabs } from "@/components/tabs";
import { pageMeta } from "@/config/meta";
import { site } from "@/config/site";
import { TECH } from "@/config/stack";
import { PostRows } from "@/features/blog/post-rows";
import { getAllPosts } from "@/features/blog/posts";
import { RotatingWord } from "@/features/home/rotating-word";
import { ScrollHint } from "@/features/home/scroll-hint";
import { Sphere } from "@/features/home/sphere";
import { getPlan, type Phase } from "@/features/learn/tracks";
import { countParts, countTotal, refTicks, TRACK_LABEL } from "@/features/learn/view";
import { FeaturedProject, ProjectCard } from "@/features/projects/project-card";
import { projects } from "@/features/projects/projects";

export const metadata = pageMeta({ path: "/" });

const REPO = `${site.github}/bakki`;
const pad = (n: number) => String(n).padStart(2, "0");
// 首屏各行的进场次序：导航先落下，文字随后逐行浮起
const rise = (i: number) => ({ "--i": i, "--t": "500ms" }) as React.CSSProperties;

function PhasePanel({ phase }: { phase: Phase }) {
  const parts = countParts(phase.counts);
  return (
    <div>
      <h3 className="text-[1.375rem] font-semibold leading-snug tracking-tight">{phase.title}</h3>
      <p className="meta mt-2">
        {phase.weeks} · {phase.counts.done} / {countTotal(phase.counts)} 已学
      </p>
      <p className="mt-5 leading-7 text-fg-2">{phase.why}</p>
      <ul className="fancy-list mt-5 space-y-2.5">
        {phase.stages.map((ref) => (
          <li key={ref.stage.id} className="flex flex-wrap items-baseline gap-x-3">
            <Link href={ref.href} className="text-fg-2 transition-colors hover:text-accent-text">
              {ref.stage.title}
            </Link>
            <span className="meta">
              {TRACK_LABEL[ref.trackId]} · {ref.stage.counts.done}/{ref.stage.topics.length}
            </span>
          </li>
        ))}
      </ul>
      <UnitTicks groups={refTicks(phase.stages)} label={`${phase.title}：${parts.map((p) => `${p.label} ${p.value}`).join("，")}`} className="mt-6" />
      {phase.milestone && (
        <p className="mt-6 border-l-2 border-accent-text pl-4 text-[0.9375rem] leading-7 text-muted">
          <span className="eyebrow mr-2">里程碑</span>
          {phase.milestone}
        </p>
      )}
    </div>
  );
}

// 首页：整屏大字首屏（背景是一团起伏的球体）→ 学习计划（竖排标签面板）→ 最近文章 → 项目 → 关于本站 → 源码。
// 形式与交互借鉴自 v4.brittanychiang.com 与 hamishw.com（见 globals.css 顶部的说明）。
// 所有数字都在构建期从内容文件统计，不手写。首屏的介绍语来自 site.tagline / role / learning（内容由站主确认）。
export default function Home() {
  const posts = getAllPosts();
  const plan = getPlan();
  const planParts = countParts(plan.counts);
  const featured = projects.filter((p) => p.featured);
  const others = projects.filter((p) => !p.featured);
  // 默认打开第一个还没学完的阶段
  const current = Math.max(
    0,
    plan.phases.findIndex((p) => p.counts.done < countTotal(p.counts)),
  );

  return (
    <div className="relative">
      <Sphere />

      <div className="shell relative z-[1]">
        <section aria-labelledby="hero-title" className="relative flex min-h-screen flex-col justify-center pb-20 pt-28">
          <div className="wrap">
            <p className="eyebrow fade-up !text-[1rem]" style={rise(0)}>
              Hi, I&apos;m
            </p>
            <h1 id="hero-title" className="big-heading fade-up mt-5" style={rise(1)}>
              <DecoderText text={`${site.author}.`} delay={900} />
            </h1>
            {/* 这两行大字只是视觉效果，完整的介绍语在下面给读屏软件 */}
            <p aria-hidden className="big-heading fade-up mt-1 text-muted" style={rise(2)}>
              {site.role}
            </p>
            <p aria-hidden className="big-heading fade-up mt-1 flex flex-wrap items-baseline gap-x-[0.3em] text-muted" style={rise(3)}>
              <span>正在学</span>
              <span className="text-fg">
                <RotatingWord words={site.learning} delay={1300} />
              </span>
            </p>
            <p className="sr-only">{site.tagline}。</p>
            <p className="fade-up mt-7 max-w-xl text-lg leading-8 text-muted" style={rise(4)}>
              {site.description}
            </p>
            <div className="fade-up mt-12 flex flex-wrap items-center gap-x-6 gap-y-4" style={rise(5)}>
              <Link href="/learn" className="btn-solid">
                看学习计划
                <ArrowRight />
              </Link>
              <Link href="/blog" className="btn">
                读文章
              </Link>
            </div>
          </div>
          <ScrollHint target="#plan" label="滚动到学习计划" />
        </section>

        <section id="plan" className="wrap sect scroll-mt-10">
          <SectionHead index="01" title="学习计划" href="/learn" linkText="完整计划" />
          <div className="grid gap-x-16 gap-y-8 md:grid-cols-[1fr_17rem]" data-reveal>
            <p className="text-lg leading-8 text-fg-2">{plan.goal}</p>
            <div className="md:pt-2">
              <SegmentedBar parts={planParts} />
              <Legend parts={planParts} className="mt-4" />
            </div>
          </div>
          <div className="mt-14" data-reveal>
            <Tabs
              label="学习计划的阶段"
              initial={current}
              items={plan.phases.map((phase, i) => ({
                key: `phase-${i + 1}`,
                label: `${pad(i + 1)} ${phase.short}`,
                panel: <PhasePanel phase={phase} />,
              }))}
            />
          </div>
        </section>

        <section id="writing" className="wrap sect">
          <SectionHead index="02" title="最近文章" href="/blog" linkText={`全部 ${posts.length} 篇`} />
          <PostRows posts={posts.slice(0, 6)} />
        </section>

        <section id="work" className="wrap sect">
          <SectionHead index="03" title="从零实现" href="/projects" linkText="全部项目" />
          <div className="space-y-20 md:space-y-28">
            {featured.map((project, i) => (
              <FeaturedProject key={project.slug} project={project} flip={i % 2 === 1} />
            ))}
          </div>

          <div className="mt-28 text-center" data-reveal>
            <h3 className="text-[1.75rem] font-semibold tracking-tight">更多实践</h3>
            <Link href="/projects" className="link mt-3 inline-block font-mono text-sm">
              查看全部项目
            </Link>
          </div>
          <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {others.map((project, i) => (
              <li key={project.slug} data-reveal style={{ "--d": `${150 + i * 100}ms` } as React.CSSProperties}>
                <ProjectCard project={project} />
              </li>
            ))}
          </ul>
        </section>

        <section id="about" className="wrap sect">
          <SectionHead index="04" title="关于本站" href="/about" linkText="了解更多" />
          <div className="grid items-start gap-x-14 gap-y-14 md:grid-cols-[3fr_2fr]">
            <div className="text-[1.0625rem] leading-8 text-fg-2" data-reveal>
              <p>这个网站本身也是一个作品：前端、后端、数据库、网关与发布流水线全部自建，运行在一台云服务器上。</p>
              <p className="mt-4">
                它此刻的真实运行情况：
                <ApiStatus className="ml-1 align-middle !text-[0.8125rem]" />
              </p>
              <p className="mt-4">用到的技术：</p>
              <ul className="fancy-list mt-4 grid max-w-md grid-cols-2 gap-x-4 gap-y-2 font-mono text-[0.8125rem] text-muted">
                {TECH.map((tech) => (
                  <li key={tech}>{tech}</li>
                ))}
              </ul>
            </div>
            <div className="mx-auto w-[70%] max-w-[18.75rem] md:mx-0 md:w-full" data-reveal style={{ "--d": "300ms" } as React.CSSProperties}>
              <a href={site.github} className="portrait" aria-label={`${site.author} 的 GitHub 主页`}>
                <Image src={site.avatar} alt={`${site.author} 的头像`} width={600} height={600} />
              </a>
            </div>
          </div>
        </section>

        <section id="source" className="sect mx-auto max-w-[37.5rem] text-center" data-reveal>
          <p className="eyebrow">05. 源码</p>
          <h2 className="medium-heading mt-5">整个网站都是开源的</h2>
          <p className="mt-6 text-balance text-[1.0625rem] leading-8 text-muted">前端、后端、部署脚本与完整的维护文档都在 GitHub 上；新文章可以用 RSS 订阅。</p>
          <div className="mt-12 flex flex-wrap justify-center gap-5">
            <a href={REPO} className="btn">
              查看源码
            </a>
            <a href="/feed.xml" className="btn">
              RSS 订阅
            </a>
          </div>
        </section>
      </div>
    </div>
  );
}
