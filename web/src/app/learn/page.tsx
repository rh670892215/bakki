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
    <div>
      <PageHead index={navIndex("/learn")} en="Roadmap" title="学习" lead={plan.goal}>
        <LearnTabs current="/learn" />
      </PageHead>

      <section className="band border-t border-line py-8">
        <Progress counts={plan.counts} />
        <p className="mt-5 text-sm leading-7 text-muted">{plan.assumption}</p>
      </section>

      {/* 计划的"为什么"：放在阶段列表之前 */}
      {plan.basis.length > 0 && (
        <section className="band border-t border-line py-10">
          <SectionHead index="A" title="为什么这样排" />
          <ol className="mt-4">
            {plan.basis.map((text, i) => (
              <li key={text} className="flex gap-3.5 border-t border-line py-3.5 first:border-t-0">
                <span className="meta pt-1">{pad(i + 1)}</span>
                <p className="text-[0.9375rem] leading-7 text-fg-2">{text}</p>
              </li>
            ))}
          </ol>
        </section>
      )}

      {plan.checkpoints.length > 0 && (
        <section className="band border-t border-line py-10">
          <SectionHead index="B" title="关键节点" />
          <ol className="mt-5 border-l border-line">
            {plan.checkpoints.map((c) => (
              <li key={c.when} className="relative pb-6 pl-6 last:pb-0">
                <span className="absolute -left-[0.3125rem] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-base bg-accent" aria-hidden />
                <p className="text-xs font-medium text-accent-text">{c.when}</p>
                <p className="mt-1 text-[0.9375rem] leading-7 text-fg-2">{c.what}</p>
              </li>
            ))}
          </ol>
        </section>
      )}

      {plan.habits.length > 0 && (
        <section className="band border-t border-line py-10">
          <SectionHead index="C" title="贯穿全程" />
          <ul className="mt-4">
            {plan.habits.map((text) => (
              <li key={text} className="border-t border-line py-3.5 text-[0.9375rem] leading-7 text-fg-2 first:border-t-0">
                {text}
              </li>
            ))}
          </ul>
        </section>
      )}

      {plan.phases.map((phase, i) => (
        <section key={phase.title} className="band border-t border-line py-10 sm:py-12">
          <p className="meta flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="rounded border border-line px-1.5 py-0.5 font-sans text-[0.6875rem]">阶段 {pad(i + 1)}</span>
            <span className="font-sans">
              {phase.weeks} · {phase.counts.done} / {countTotal(phase.counts)} 已学
            </span>
          </p>
          <h2 className="mt-3.5 text-xl font-semibold tracking-tight sm:text-2xl">{phase.title}</h2>
          <p className="mt-2.5 leading-7 text-muted">{phase.why}</p>
          <UnitTicks
            groups={refTicks(phase.stages)}
            label={`${phase.title}：${countParts(phase.counts)
              .map((p) => `${p.label} ${p.value}`)
              .join("，")}`}
            className="mt-5"
          />
          <ul className="mt-5">
            {phase.stages.map((ref) => (
              <li key={ref.stage.id}>
                <Link href={ref.href} className="group -mx-3 flex items-baseline gap-3 rounded-lg px-3 py-2.5 transition-colors hover:bg-surface-2">
                  <span className="w-8 shrink-0 text-xs text-subtle">{TRACK_LABEL[ref.trackId]}</span>
                  <span className="min-w-0 text-[0.9375rem] transition-colors group-hover:text-accent-text">{ref.stage.title}</span>
                  <span className="leader" aria-hidden />
                  {ref.stage.weeks && <span className="hidden shrink-0 text-xs text-subtle sm:block">{ref.stage.weeks}</span>}
                  <span className="meta w-10 shrink-0 text-right">
                    {ref.stage.counts.done}/{ref.stage.topics.length}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          {phase.milestone && <Callout label="里程碑">{phase.milestone}</Callout>}
        </section>
      ))}
    </div>
  );
}
