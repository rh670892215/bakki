import Link from "next/link";
import { ArrowUpRight } from "@/components/icons";
import { Legend, SegmentedBar, StatusMark } from "@/components/progress";
import { STATUS, type Counts, type Stage, type Track } from "./tracks";
import { countParts, statusTone } from "./view";

const pad = (n: number) => String(n).padStart(2, "0");

// 进度摘要：分段条 + 带数字的图例
export function Progress({ counts }: { counts: Counts }) {
  const parts = countParts(counts);
  return (
    <div>
      <SegmentedBar parts={parts} />
      <Legend parts={parts} className="mt-3.5" />
    </div>
  );
}

// 作品 / 里程碑
export function Callout({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mt-5 rounded-xl border border-line bg-surface p-4">
      <p className="text-xs font-medium text-accent-text">{label}</p>
      <p className="mt-1.5 text-[0.9375rem] leading-7 text-fg-2">{children}</p>
    </div>
  );
}

function StageSection({ stage, index }: { stage: Stage; index: number }) {
  return (
    <section id={stage.id} className="band scroll-mt-24 border-t border-line py-10 sm:py-12">
      <p className="meta flex flex-wrap items-center gap-x-2.5 gap-y-1">
        <span className="rounded border border-line px-1.5 py-0.5 text-[0.6875rem]">{pad(index + 1)}</span>
        <span className="font-sans">
          {stage.counts.done} / {stage.topics.length} 已学{stage.weeks && ` · ${stage.weeks}`}
        </span>
      </p>
      <h2 className="mt-3.5 text-xl font-semibold tracking-tight sm:text-2xl">{stage.title}</h2>
      <p className="mt-2.5 leading-7 text-muted">{stage.goal}</p>
      <SegmentedBar parts={countParts(stage.counts)} className="mt-5 max-w-40" />

      <ul className="mt-6">
        {stage.topics.map((topic) => (
          <li key={topic.name} className="flex gap-3.5 border-t border-line py-3.5">
            <StatusMark tone={statusTone(topic.status)} label={STATUS[topic.status]} />
            <div className="min-w-0 flex-1">
              <p className={`text-[0.9375rem] ${topic.status === "planned" ? "text-fg-2" : "font-medium"}`}>
                {topic.name}
                {topic.optional && <span className="ml-2 whitespace-nowrap rounded-full border border-line px-2 py-px text-xs font-normal text-subtle">选修</span>}
              </p>
              {(topic.posts.length > 0 || topic.resources.length > 0 || topic.links.length > 0) && (
                <p className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[0.8125rem]">
                  {topic.posts.map((post) => (
                    <Link key={post.slug} href={`/blog/${post.slug}`} className="u-link text-accent-text">
                      笔记 · {post.title}
                    </Link>
                  ))}
                  {topic.resources.map((r) =>
                    r.url ? (
                      <a key={r.id} href={r.url} className="inline-flex items-center gap-1 text-subtle transition-colors hover:text-fg">
                        {r.title}
                        <ArrowUpRight />
                      </a>
                    ) : (
                      <Link key={r.id} href={`/shelf#${r.id}`} className="text-subtle transition-colors hover:text-fg">
                        {r.title}
                      </Link>
                    ),
                  )}
                  {topic.links.map((link) => (
                    <a key={link.url} href={link.url} className="inline-flex items-center gap-1 text-subtle transition-colors hover:text-fg">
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
