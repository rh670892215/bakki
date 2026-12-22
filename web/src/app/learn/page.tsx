import Link from "next/link";
import { navIndex } from "@/components/nav";
import { UnitTicks } from "@/components/progress";
import { PageHead, SectionHead } from "@/components/section-label";
import { pageMeta } from "@/config/meta";
import { LearnTabs } from "@/features/learn/learn-tabs";
import { Callout, Progress } from "@/features/learn/roadmap";
import { getPlan } from "@/features/learn/tracks";
import { countParts, countTotal, refTicks, TRACK_LABEL } from "@/features/learn/view";

export const metadata = pageMeta({
  title: "学习计划",
  description: "全栈 + AI Agent 学习计划：把前端、后端、AI 三条路线串成按时间推进的阶段。",
  path: "/learn",
});

const pad = (n: number) => String(n).padStart(2, "0");

// 全栈 + AI Agent 学习计划：把三条路线串成按时间推进的阶段，进度由各主题状态自动汇总
export default function LearnOverview() {
  const plan = getPlan();
  return (
    <div className="shell">
      <div className="wrap">
        <PageHead index={navIndex("/learn")} en="Roadmap" title="学习" lead={plan.goal}>
          <LearnTabs current="/learn" />
        </PageHead>

        <section className="grid items-start gap-x-16 gap-y-8 pb-6 pt-14 md:grid-cols-[20rem_1fr]" data-reveal>
          <Progress counts={plan.counts} />
          <p className="text-[0.9375rem] leading-7 text-muted">{plan.assumption}</p>
        </section>

        {/* 计划的"为什么"：放在阶段列表之前 */}
        {plan.basis.length > 0 && (
          <section className="sect">
            <SectionHead index="01" title="为什么这样排" />
            <ol className="grid gap-x-14 gap-y-10 md:grid-cols-2">
              {plan.basis.map((text, i) => (
                <li key={text} className="flex gap-5" data-reveal>
                  <span className="pt-1 font-mono text-sm text-accent-text">{pad(i + 1)}</span>
                  <p className="leading-8 text-fg-2">{text}</p>
                </li>
              ))}
            </ol>
          </section>
        )}

        {plan.checkpoints.length > 0 && (
          <section className="sect">
            <SectionHead index="02" title="关键节点" />
            <ol className="grid gap-x-10 gap-y-10 md:grid-cols-2 lg:grid-cols-4">
              {plan.checkpoints.map((c, i) => (
                <li key={c.when} className="relative border-t border-line-strong pt-6" data-reveal style={{ "--d": `${150 + i * 100}ms` } as React.CSSProperties}>
                  <span className="absolute -top-[0.3125rem] left-0 h-2.5 w-2.5 rounded-full bg-accent-text" aria-hidden />
                  <p className="eyebrow">{c.when}</p>
                  <p className="mt-3 text-[0.9375rem] leading-7 text-fg-2">{c.what}</p>
                </li>
              ))}
            </ol>
          </section>
        )}

        {plan.habits.length > 0 && (
          <section className="sect">
            <SectionHead index="03" title="贯穿全程" />
            <ul className="fancy-list max-w-4xl space-y-4" data-reveal>
              {plan.habits.map((text) => (
                <li key={text} className="leading-8 text-fg-2">
                  {text}
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="sect">
          <SectionHead index="04" title="阶段安排" />
          <ol>
            {plan.phases.map((phase, i) => (
              <li key={phase.title} className="grid gap-x-14 gap-y-6 border-t border-line py-12 md:grid-cols-[13rem_minmax(0,1fr)]" data-reveal>
                <div>
                  <p className="font-mono text-5xl font-light tabular-nums text-accent-text">{pad(i + 1)}</p>
                  <p className="meta mt-4">{phase.weeks}</p>
                  <p className="meta mt-1">
                    {phase.counts.done} / {countTotal(phase.counts)} 已学
                  </p>
                  <UnitTicks
                    groups={refTicks(phase.stages)}
                    label={`${phase.title}：${countParts(phase.counts)
                      .map((p) => `${p.label} ${p.value}`)
                      .join("，")}`}
                    className="mt-5"
                  />
                </div>
                <div className="min-w-0">
                  <h3 className="text-[1.75rem] font-semibold leading-tight tracking-tight">{phase.title}</h3>
                  <p className="mt-4 text-[1.0625rem] leading-8 text-muted">{phase.why}</p>
                  <ul className="mt-6 border-t border-line">
                    {phase.stages.map((ref) => (
                      <li key={ref.stage.id}>
                        <Link href={ref.href} className="row group -mx-4 flex items-baseline gap-4 border-b border-line px-4 py-3.5 md:mx-0">
                          <span className="w-9 shrink-0 font-mono text-xs text-accent-text">{TRACK_LABEL[ref.trackId]}</span>
                          <span className="min-w-0 flex-1 transition-colors duration-250 group-hover:text-accent-text">{ref.stage.title}</span>
                          {ref.stage.weeks && <span className="meta hidden shrink-0 sm:block">{ref.stage.weeks}</span>}
                          <span className="meta w-12 shrink-0 text-right">
                            {ref.stage.counts.done}/{ref.stage.topics.length}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                  {phase.milestone && <Callout label="里程碑">{phase.milestone}</Callout>}
                </div>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
}
