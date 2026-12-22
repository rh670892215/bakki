import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight } from "@/components/icons";
import { navIndex } from "@/components/nav";
import { Legend, SegmentedBar, StatusMark, type Part, type Tone } from "@/components/progress";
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
    <div>
      <PageHead index={navIndex("/interview")} en="Interview" title="面试" lead="按技术方向整理的高频面试题，每道题关联学习路线、自己的笔记与题库。" />

      <section className="band border-t border-line py-8">
        <SegmentedBar parts={all} />
        <Legend parts={all} className="mt-3.5" />
        <p className="mt-5 text-sm leading-7 text-muted">
          标记“已掌握”的标准：不看资料，3 分钟内讲清原理、举出例子、说出取舍。真实面经以牛客与 CodeTop 为主要来源。
        </p>
        <nav aria-label="题目分区" className="mt-6 flex flex-wrap gap-1.5 text-[0.8125rem]">
          {sections.map((s) => (
            <a
              key={s.id}
              href={`#${s.id}`}
              className="rounded-full border border-line px-2.5 py-1 text-muted transition-colors hover:border-line-strong hover:text-fg"
            >
              {s.title}
              <span className="ml-1.5 font-mono text-[0.6875rem] text-subtle">{s.questions.length}</span>
            </a>
          ))}
        </nav>
      </section>

      {sections.map((s, i) => (
        <section key={s.id} id={s.id} className="band scroll-mt-24 border-t border-line py-10 sm:py-12">
          <p className="meta flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="rounded border border-line px-1.5 py-0.5 text-[0.6875rem]">{String(i + 1).padStart(2, "0")}</span>
            <span className="font-sans">{s.questions.length} 道题</span>
          </p>
          <h2 className="mt-3.5 text-xl font-semibold tracking-tight sm:text-2xl">{s.title}</h2>
          <SegmentedBar parts={parts(s.counts)} className="mt-4 max-w-40" />

          {(s.relates.length > 0 || s.resources.length > 0) && (
            <p className="mt-5 flex flex-wrap gap-x-4 gap-y-1 text-[0.8125rem]">
              {s.relates.map((r) => (
                <Link key={r.stage.id} href={r.href} className="u-link text-muted">
                  路线 · {r.stage.title}
                </Link>
              ))}
              {s.resources.map((r) =>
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
            </p>
          )}

          <ul className="mt-6">
            {s.questions.map((q) => (
              <li key={q.q} className="flex gap-3.5 border-t border-line py-3.5">
                <StatusMark tone={TONE[q.status]} label={Q_STATUS[q.status]} />
                <div className="min-w-0 flex-1">
                  <p className={`text-[0.9375rem] leading-7 ${q.status === "todo" ? "text-fg-2" : "font-medium"}`}>{q.q}</p>
                  {q.posts.length > 0 && (
                    <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[0.8125rem]">
                      {q.posts.map((p) => (
                        <Link key={p.slug} href={`/blog/${p.slug}`} className="u-link text-accent-text">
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
  );
}
