import Link from "next/link";
import { STATUS, type Stage, type Status, type Track } from "./tracks";

const PILL: Record<Status, string> = {
  done: "bg-ink text-paper",
  learning: "bg-clay text-paper",
  planned: "border border-line-strong text-subtle",
};

export function StatusPill({ status }: { status: Status }) {
  return (
    <span className={`mt-0.5 inline-flex w-14 shrink-0 justify-center self-start rounded-full px-2 py-0.5 text-xs ${PILL[status]}`}>
      {STATUS[status]}
    </span>
  );
}

// 进度条：已学 / 学习中 / 计划 三段
export function Progress({ counts }: { counts: Track["counts"] }) {
  const total = counts.done + counts.learning + counts.planned || 1;
  return (
    <div className="space-y-3">
      <p className="font-mono text-sm uppercase tracking-wider text-subtle">
        已学 {counts.done} · 学习中 {counts.learning} · 计划 {counts.planned}
      </p>
      <div className="flex h-1.5 overflow-hidden rounded-full bg-line">
        <div className="bg-ink" style={{ width: `${(counts.done / total) * 100}%` }} />
        <div className="bg-clay" style={{ width: `${(counts.learning / total) * 100}%` }} />
      </div>
    </div>
  );
}

function StageSection({ stage, index }: { stage: Stage; index: number }) {
  const done = stage.topics.filter((t) => t.status === "done").length;
  return (
    <section id={stage.id} className="grid scroll-mt-8 gap-6 border-t border-line-strong pt-8 md:grid-cols-[17rem_1fr] md:gap-10">
      <div>
        <p className="font-mono text-sm text-subtle">{String(index + 1).padStart(2, "0")}</p>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight">{stage.title}</h2>
        <p className="mt-2 text-sm leading-6 text-muted">{stage.goal}</p>
        <p className="mt-3 font-mono text-xs text-subtle">
          {done} / {stage.topics.length} 已学
        </p>
      </div>
      <div>
        <ul className="divide-y divide-line border-y border-line">
          {stage.topics.map((topic) => (
            <li key={topic.name} className="flex gap-4 py-3.5">
              <StatusPill status={topic.status} />
              <div className="min-w-0 flex-1">
                <p className={topic.status === "planned" ? "text-ink-2" : "font-medium"}>{topic.name}</p>
                {(topic.posts.length > 0 || topic.resources.length > 0) && (
                  <p className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                    {topic.posts.map((post) => (
                      <Link key={post.slug} href={`/blog/${post.slug}`} className="text-muted underline decoration-line-strong underline-offset-4 hover:text-ink hover:decoration-clay">
                        笔记 · {post.title}
                      </Link>
                    ))}
                    {topic.resources.map((r) =>
                      r.url ? (
                        <a key={r.id} href={r.url} className="text-subtle hover:text-ink">
                          {r.title} ↗
                        </a>
                      ) : (
                        <Link key={r.id} href={`/shelf#${r.id}`} className="text-subtle hover:text-ink">
                          {r.title}
                        </Link>
                      ),
                    )}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ul>
        {stage.practice && (
          <p className="mt-4 rounded-xl bg-card px-5 py-4 text-sm leading-6">
            <span className="mr-3 font-semibold">阶段作品</span>
            <span className="text-muted">{stage.practice}</span>
          </p>
        )}
      </div>
    </section>
  );
}

export function Roadmap({ track }: { track: Track }) {
  return (
    <div className="space-y-14">
      {track.stages.map((stage, i) => (
        <StageSection key={stage.title} stage={stage} index={i} />
      ))}
    </div>
  );
}
