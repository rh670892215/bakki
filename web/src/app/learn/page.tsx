import Link from "next/link";
import { ArrowRight } from "@/components/icons";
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
      <PageHead index={navIndex("/learn")} en="Roadmap" title="学习" lead={plan.goal} />

      <div className="mt-14 md:mt-20">
        <LearnTabs current="/learn" />
      </div>

      <div className="mt-10 grid gap-x-10 gap-y-8 pb-14 md:pb-20 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <Progress counts={plan.counts} />
        </div>
        <p className="text-sm leading-7 text-muted lg:col-span-6 lg:col-start-7">{plan.assumption}</p>
      </div>

      {/* 这样排的依据、关键节点、贯穿全程的做法：计划的"为什么"，放在阶段列表之前 */}
      <div className="grid gap-x-10 gap-y-14 pb-14 md:pb-20 lg:grid-cols-12">
        {plan.basis.length > 0 && (
          <section className="lg:col-span-6">
            <SectionHead title="为什么这样排" en="Basis" />
            <ol className="mt-2">
              {plan.basis.map((text, i) => (
                <li key={text} className="grid grid-cols-[2.25rem_1fr] gap-x-2 border-b border-line py-4">
                  <span className="eyebrow pt-1.5">{pad(i + 1)}</span>
                  <p className="text-[0.9375rem] leading-7 text-ink-2">{text}</p>
                </li>
              ))}
            </ol>
          </section>
        )}

        <div className="space-y-14 lg:col-span-5 lg:col-start-8">
          {plan.checkpoints.length > 0 && (
            <section>
              <SectionHead title="关键节点" en="Checkpoints" />
              <ol className="mt-2">
                {plan.checkpoints.map((c) => (
                  <li key={c.when} className="border-b border-line py-4">
                    <p className="eyebrow normal-case tracking-normal">{c.when}</p>
                    <p className="mt-1.5 text-[0.9375rem] leading-7 text-ink-2">{c.what}</p>
                  </li>
                ))}
              </ol>
            </section>
          )}
          {plan.habits.length > 0 && (
            <section>
              <SectionHead title="贯穿全程" en="Habits" />
              <ul className="mt-2">
                {plan.habits.map((text) => (
                  <li key={text} className="border-b border-line py-4 text-[0.9375rem] leading-7 text-ink-2">
                    {text}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>

      <ol>
        {plan.phases.map((phase, i) => (
          <li key={phase.title} className="grid gap-x-10 gap-y-7 border-t border-ink pb-14 pt-5 md:pb-20 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <p className="eyebrow flex gap-3">
                <span className="text-seal">阶段 {pad(i + 1)}</span>
                <span>{phase.weeks}</span>
              </p>
              <h2 className="display mt-4 text-[2rem] leading-[1.2] md:text-[2.4rem]">{phase.title}</h2>
              <p className="mt-4 max-w-md leading-7 text-muted">{phase.why}</p>
            </div>

            <div className="lg:col-span-7 lg:col-start-6">
              <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3">
                <UnitTicks
                  groups={refTicks(phase.stages)}
                  label={`${phase.title}：${countParts(phase.counts)
                    .map((p) => `${p.label} ${p.value}`)
                    .join("，")}`}
                />
                <p className="font-mono text-xs tabular-nums text-subtle">
                  {phase.counts.done} / {countTotal(phase.counts)} 已学
                </p>
              </div>
              <ul className="mt-5 border-t border-line">
                {phase.stages.map((ref) => (
                  <li key={ref.stage.id} className="border-b border-line">
                    <Link href={ref.href} className="group flex items-baseline gap-4 py-3.5">
                      <span className="eyebrow w-9 shrink-0 normal-case tracking-normal">{TRACK_LABEL[ref.trackId]}</span>
                      <span className="min-w-0 flex-1 decoration-seal decoration-1 underline-offset-[0.25em] group-hover:underline">
                        {ref.stage.title}
                      </span>
                      {ref.stage.weeks && <span className="hidden shrink-0 text-[0.8125rem] text-subtle sm:block">{ref.stage.weeks}</span>}
                      <span className="w-12 shrink-0 text-right font-mono text-xs tabular-nums text-subtle">
                        {ref.stage.counts.done} / {ref.stage.topics.length}
                      </span>
                      <ArrowRight className="self-center text-subtle transition-all duration-300 ease-swift group-hover:translate-x-1 group-hover:text-seal" />
                    </Link>
                  </li>
                ))}
              </ul>
              {phase.milestone && <Callout label="里程碑">{phase.milestone}</Callout>}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
