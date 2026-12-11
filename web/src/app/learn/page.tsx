import type { Metadata } from "next";
import Link from "next/link";
import { LearnTabs } from "@/features/learn/learn-tabs";
import { Progress } from "@/features/learn/roadmap";
import { getPlan } from "@/features/learn/tracks";

export const metadata: Metadata = { title: "技术学习 · 全栈计划" };

const TRACK_LABEL = { backend: "后端", frontend: "前端", ai: "AI" } as const;

// 全栈 + AI Agent 学习计划：把三条路线串成按时间推进的阶段，进度由各主题状态自动汇总
export default function LearnOverview() {
  const plan = getPlan();
  return (
    <div className="mx-auto w-full max-w-[1280px] px-6 pt-10 md:px-10 md:pt-16">
      <header className="mb-12 grid gap-8 md:grid-cols-[1fr_1.2fr] md:items-end">
        <div className="space-y-6">
          <h1 className="text-5xl font-semibold tracking-tight md:text-7xl">技术学习</h1>
          <LearnTabs current="/learn" />
        </div>
        <p className="font-serif text-xl leading-relaxed text-ink-2 md:text-2xl">{plan.goal}</p>
      </header>

      <div className="mb-16 grid gap-6 rounded-2xl bg-card p-6 md:grid-cols-[1fr_1fr] md:items-end md:p-8">
        <Progress counts={plan.counts} />
        <p className="text-sm leading-6 text-muted md:text-right">{plan.assumption}</p>
      </div>

      <ol className="space-y-14">
        {plan.phases.map((phase, i) => (
          <li key={phase.title} className="grid gap-6 border-t border-line-strong pt-8 md:grid-cols-[17rem_1fr] md:gap-10">
            <div>
              <p className="font-mono text-sm text-subtle">
                阶段 {String(i + 1).padStart(2, "0")} · {phase.weeks}
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight">{phase.title}</h2>
              <p className="mt-2 text-sm leading-6 text-muted">{phase.why}</p>
            </div>
            <div className="space-y-4">
              <Progress counts={phase.counts} />
              <ul className="divide-y divide-line border-y border-line">
                {phase.stages.map((ref) => (
                  <li key={ref.stage.id}>
                    <Link href={ref.href} className="group flex items-baseline justify-between gap-4 py-3">
                      <span>
                        <span className="mr-3 inline-block w-10 text-xs text-subtle">{TRACK_LABEL[ref.trackId]}</span>
                        <span className="group-hover:underline group-hover:decoration-clay group-hover:underline-offset-4">
                          {ref.stage.title}
                        </span>
                      </span>
                      <span className="shrink-0 font-mono text-xs text-subtle">
                        {ref.stage.counts.done} / {ref.stage.topics.length} 已学
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <p className="rounded-xl bg-card px-5 py-4 text-sm leading-6">
                <span className="mr-3 font-semibold">里程碑</span>
                <span className="text-muted">{phase.milestone}</span>
              </p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
