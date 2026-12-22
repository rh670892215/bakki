import Link from "next/link";
import { ArrowUpRight } from "@/components/icons";
import { Legend, SegmentedBar, StatusMark } from "@/components/progress";
import { STATUS, type Counts, type Stage, type Track } from "./tracks";
import { countParts, statusTone } from "./view";

const pad = (n: number) => String(n).padStart(2, "0");

// 进度摘要：分段条 + 带数字的图例
export function Progress({ counts, className = "" }: { counts: Counts; className?: string }) {
  const parts = countParts(counts);
  return (
    <div className={className}>
      <SegmentedBar parts={parts} />
      <Legend parts={parts} className="mt-4" />
    </div>
  );
}

// 作品 / 里程碑：左边一条强调色竖线
export function Callout({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <p className="mt-6 border-l-2 border-accent-text pl-4 text-[0.9375rem] leading-7 text-muted">
      <span className="eyebrow mr-2">{label}</span>
      {children}
    </p>
  );
}

function StageSection({ stage, index }: { stage: Stage; index: number }) {
  return (
    <section id={stage.id} className="scroll-mt-28 border-t border-line py-12 first:border-t-0 first:pt-0" data-reveal>
      <p className="eyebrow">
        {pad(index + 1)}. {stage.counts.done} / {stage.topics.length} 已学{stage.weeks && ` · ${stage.weeks}`}
      </p>
      <h2 className="mt-3 text-[1.75rem] font-semibold leading-tight tracking-tight">{stage.title}</h2>
      <p className="mt-4 text-[1.0625rem] leading-8 text-muted">{stage.goal}</p>
      <SegmentedBar parts={countParts(stage.counts)} className="mt-6 max-w-48" />

      <ul className="mt-7">
        {stage.topics.map((topic) => (
          <li key={topic.name} className="flex gap-4 border-t border-line py-4">
            <StatusMark tone={statusTone(topic.status)} label={STATUS[topic.status]} />
            <div className="min-w-0 flex-1">
              <p className={topic.status === "planned" ? "text-fg-2" : "font-medium"}>
                {topic.name}
                {topic.optional && <span className="ml-2.5 whitespace-nowrap font-mono text-xs font-normal text-subtle">选修</span>}
              </p>
              {(topic.posts.length > 0 || topic.resources.length > 0 || topic.links.length > 0) && (
                <p className="mt-1.5 flex flex-wrap gap-x-5 gap-y-1 text-[0.875rem]">
                  {topic.posts.map((post) => (
                    <Link key={post.slug} href={`/blog/${post.slug}`} className="link">
                      笔记 · {post.title}
                    </Link>
                  ))}
                  {topic.resources.map((r) =>
                    r.url ? (
                      <a key={r.id} href={r.url} className="inline-flex items-center gap-1 text-subtle transition-colors hover:text-accent-text">
                        {r.title}
                        <ArrowUpRight />
                      </a>
                    ) : (
                      <Link key={r.id} href={`/shelf#${r.id}`} className="text-subtle transition-colors hover:text-accent-text">
                        {r.title}
                      </Link>
                    ),
                  )}
                  {topic.links.map((link) => (
                    <a key={link.url} href={link.url} className="inline-flex items-center gap-1 text-subtle transition-colors hover:text-accent-text">
                      {link.label}
                      <ArrowUpRight />
                    </a>
                  ))}
                </p>
              )}
            </div>
          </li>
        ))}
      </ul>
      {stage.practice && <Callout label="阶段作品">{stage.practice}</Callout>}
    </section>
  );
}

export function Roadmap({ track }: { track: Track }) {
  return (
    <div>
      {track.stages.map((stage, i) => (
        <StageSection key={stage.id} stage={stage} index={i} />
      ))}
    </div>
  );
}
