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

const TONE: Record<QStatus, Tone> = { ready: "ink", reviewing: "seal", todo: "track" };
const ORDER = Object.keys(Q_STATUS) as QStatus[];
const parts = (counts: QCounts): Part[] => ORDER.map((s) => ({ label: Q_STATUS[s], value: counts[s], tone: TONE[s] }));

// 面试准备：按领域组织的高频题，关联学习路线、笔记与题库。content/interview.yaml 中 published: false 时不公开。
export default function InterviewPage() {
  if (!interviewPublished()) notFound();
  const { sections, counts } = getInterview();
  const all = parts(counts);

  return (
    <div className="shell">
      <PageHead
        index={navIndex("/interview")}
        en="Interview"
        title="面试"
        lead="按技术方向整理的高频面试题，每道题关联学习路线、自己的笔记与题库。"
      />

      <div className="mt-14 grid gap-x-10 gap-y-8 border-t border-ink pt-8 md:mt-20 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <SegmentedBar parts={all} />
          <Legend parts={all} className="mt-4" />
        </div>
        <p className="text-sm leading-7 text-muted lg:col-span-6 lg:col-start-7">
          标记“已掌握”的标准：不看资料，3 分钟内讲清原理、举出例子、说出取舍。真实面经以牛客与 CodeTop 为主要来源。
        </p>
      </div>

      <nav aria-label="题目分区" className="mt-10 flex flex-wrap gap-x-6 gap-y-1 pb-14 text-sm md:pb-20">
        {sections.map((s) => (
          <a key={s.id} href={`#${s.id}`} className="group py-1 text-muted transition-colors hover:text-ink">
            <span className="decoration-seal decoration-1 underline-offset-[0.3em] group-hover:underline">{s.title}</span>
            <span className="ml-1.5 font-mono text-[0.6875rem] text-subtle">{s.questions.length}</span>
          </a>
        ))}
      </nav>

      {sections.map((s, i) => (
        <section key={s.id} id={s.id} className="grid scroll-mt-8 gap-x-10 gap-y-7 border-t border-ink pb-14 pt-5 md:pb-20 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="eyebrow flex gap-3">
              <span className="text-seal">{String(i + 1).padStart(2, "0")}</span>
              <span>{s.questions.length} 道题</span>
            </p>
            <h2 className="display mt-4 text-[2rem] leading-[1.2] md:text-[2.4rem]">{s.title}</h2>
            <SegmentedBar parts={parts(s.counts)} className="mt-6 max-w-48" />

            {s.relates.length > 0 && (
              <div className="mt-8 text-sm">
                <p className="eyebrow mb-2">学习路线</p>
                <ul className="space-y-1.5">
                  {s.relates.map((r) => (
                    <li key={r.stage.id}>
                      <Link href={r.href} className="u-link text-ink-2">
                        {r.stage.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {s.resources.length > 0 && (
              <div className="mt-6 text-sm">
                <p className="eyebrow mb-2">题库与资料</p>
                <ul className="space-y-1.5">
                  {s.resources.map((r) => (
                    <li key={r.id}>
                      {r.url ? (
                        <a href={r.url} className="inline-flex items-center gap-1.5 text-ink-2 transition-colors hover:text-ink">
                          {r.title}
                          <ArrowUpRight className="text-subtle" />
                        </a>
                      ) : (
                        <Link href={`/shelf#${r.id}`} className="text-ink-2 transition-colors hover:text-ink">
                          {r.title}
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <ul className="border-t border-line lg:col-span-7 lg:col-start-6">
            {s.questions.map((q) => (
              <li key={q.q} className="flex gap-4 border-b border-line py-4">
                <StatusMark tone={TONE[q.status]} label={Q_STATUS[q.status]} />
                <div className="min-w-0 flex-1">
                  <p className={q.status === "todo" ? "text-ink-2" : "font-medium"}>{q.q}</p>
                  {q.posts.length > 0 && (
                    <p className="mt-1.5 flex flex-wrap gap-x-5 gap-y-1 text-sm">
                      {q.posts.map((p) => (
                        <Link key={p.slug} href={`/blog/${p.slug}`} className="u-link text-ink-2">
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
