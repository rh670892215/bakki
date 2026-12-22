import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight } from "@/components/icons";
import { navIndex } from "@/components/nav";
import { Legend, SegmentedBar, StatusMark, type Part, type Tone } from "@/components/progress";
import { ScrollSpy } from "@/components/scroll-spy";
import { PageHead } from "@/components/section-label";
import { pageMeta } from "@/config/meta";
import { getInterview, interviewPublished, Q_STATUS, type QCounts, type QStatus } from "@/features/interview/interview";

export const metadata = pageMeta({
  title: "面试准备",
  description: "按技术方向整理的高频面试题，每道题关联学习路线、自己的笔记与题库。",
  path: "/interview",
});

const TONE: Record<QStatus, Tone> = { ready: "done", reviewing: "active", todo: "todo" };
const ORDER = Object.keys(Q_STATUS) as QStatus[];
const parts = (counts: QCounts): Part[] => ORDER.map((s) => ({ label: Q_STATUS[s], value: counts[s], tone: TONE[s] }));

// 面试准备：按领域组织的高频题，关联学习路线、笔记与题库。content/interview.yaml 中 published: false 时不公开。
export default function InterviewPage() {
  if (!interviewPublished()) notFound();
  const { sections, counts } = getInterview();
  const all = parts(counts);

  return (
    <div className="shell">
      <div className="wrap">
        <PageHead index={navIndex("/interview")} en="Interview" title="面试" lead="按技术方向整理的高频面试题，每道题关联学习路线、自己的笔记与题库。" />

        <section className="grid items-start gap-x-16 gap-y-8 pb-6 pt-14 md:grid-cols-[20rem_1fr]" data-reveal>
          <div>
            <SegmentedBar parts={all} />
            <Legend parts={all} className="mt-4" />
          </div>
          <p className="text-[0.9375rem] leading-7 text-muted">
            标记“已掌握”的标准：不看资料，3 分钟内讲清原理、举出例子、说出取舍。真实面经以牛客与 CodeTop 为主要来源。
          </p>
        </section>

        {/* 左边是随滚动高亮的分区导航（宽屏），右边是逐个分区的题目 */}
        <div className="grid gap-x-16 pb-10 pt-16 lg:grid-cols-[15rem_minmax(0,1fr)]">
          <aside className="hidden lg:block">
            <div className="sticky top-28 max-h-[calc(100vh-9rem)] overflow-y-auto">
              <ScrollSpy label="题目分区" title="分区" items={sections.map((s) => ({ id: s.id, text: s.title, note: String(s.questions.length) }))} />
            </div>
          </aside>

          <div>
            {sections.map((s, i) => (
              <section key={s.id} id={s.id} className="scroll-mt-28 border-t border-line py-12 first:border-t-0 first:pt-0" data-reveal>
                <p className="eyebrow">
                  {String(i + 1).padStart(2, "0")}. {s.questions.length} 道题
                </p>
                <h2 className="mt-3 text-[1.75rem] font-semibold leading-tight tracking-tight">{s.title}</h2>
                <SegmentedBar parts={parts(s.counts)} className="mt-5 max-w-48" />

                {(s.relates.length > 0 || s.resources.length > 0) && (
                  <p className="mt-6 flex flex-wrap gap-x-5 gap-y-1 text-[0.875rem]">
                    {s.relates.map((r) => (
                      <Link key={r.stage.id} href={r.href} className="link">
                        路线 · {r.stage.title}
                      </Link>
                    ))}
                    {s.resources.map((r) =>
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
                  </p>
                )}

                <ul className="mt-7">
                  {s.questions.map((q) => (
                    <li key={q.q} className="flex gap-4 border-t border-line py-4">
                      <StatusMark tone={TONE[q.status]} label={Q_STATUS[q.status]} />
                      <div className="min-w-0 flex-1">
                        <p className={`leading-7 ${q.status === "todo" ? "text-fg-2" : "font-medium"}`}>{q.q}</p>
                        {q.posts.length > 0 && (
                          <p className="mt-1.5 flex flex-wrap gap-x-5 gap-y-1 text-[0.875rem]">
                            {q.posts.map((p) => (
                              <Link key={p.slug} href={`/blog/${p.slug}`} className="link">
                                笔记 · {p.title}
                              </Link>
                            ))}
                          </p>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
