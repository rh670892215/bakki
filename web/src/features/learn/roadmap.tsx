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
      <Legend parts={parts} className="mt-4" />
    </div>
  );
}

// 作品 / 里程碑：左侧一条朱色竖线
export function Callout({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mt-6 border-l-2 border-seal pl-5">
      <p className="eyebrow">{label}</p>
      <p className="mt-1.5 leading-7 text-ink-2">{children}</p>
    </div>
  );
}

function StageSection({ stage, index }: { stage: Stage; index: number }) {
  return (
    <section id={stage.id} className="grid scroll-mt-8 gap-x-10 gap-y-7 border-t border-ink pb-14 pt-5 md:pb-20 lg:grid-cols-12">
      <div className="lg:col-span-4">
        <p className="eyebrow flex flex-wrap gap-x-3">
          <span className="text-seal">{pad(index + 1)}</span>
          <span>
            {stage.counts.done} / {stage.topics.length} 已学
          </span>
          {stage.weeks && <span className="normal-case tracking-normal">{stage.weeks}</span>}
        </p>
        <h2 className="display mt-4 text-[2rem] leading-[1.2] md:text-[2.4rem]">{stage.title}</h2>
        <p className="mt-4 max-w-md leading-7 text-muted">{stage.goal}</p>
        <SegmentedBar parts={countParts(stage.counts)} className="mt-6 max-w-48" />
      </div>

      <div className="lg:col-span-7 lg:col-start-6">
        <ul className="border-t border-line">
          {stage.topics.map((topic) => (
            <li key={topic.name} className="flex gap-4 border-b border-line py-4">
              <StatusMark tone={statusTone(topic.status)} label={STATUS[topic.status]} />
              <div className="min-w-0 flex-1">
                <p className={topic.status === "planned" ? "text-ink-2" : "font-medium"}>
                  {topic.name}
                  {topic.optional && <span className="ml-2.5 whitespace-nowrap text-[0.8125rem] font-normal text-subtle">选修</span>}
                </p>
                {(topic.posts.length > 0 || topic.resources.length > 0 || topic.links.length > 0) && (
                  <p className="mt-1.5 flex flex-wrap gap-x-5 gap-y-1 text-sm">
                    {topic.posts.map((post) => (
                      <Link key={post.slug} href={`/blog/${post.slug}`} className="u-link text-ink-2">
                        笔记 · {post.title}
                      </Link>
                    ))}
                    {topic.resources.map((r) =>
                      r.url ? (
                        <a key={r.id} href={r.url} className="inline-flex items-center gap-1 text-subtle transition-colors hover:text-ink">
                          {r.title}
                          <ArrowUpRight />
                        </a>
                      ) : (
                        <Link key={r.id} href={`/shelf#${r.id}`} className="text-subtle transition-colors hover:text-ink">
                          {r.title}
                        </Link>
                      ),
                    )}
                    {topic.links.map((link) => (
                      <a key={link.url} href={link.url} className="inline-flex items-center gap-1 text-subtle transition-colors hover:text-ink">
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
      </div>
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
