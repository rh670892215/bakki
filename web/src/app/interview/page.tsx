import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getInterview, interviewPublished, Q_STATUS, type QCounts, type QStatus } from "@/features/interview/interview";

export const metadata: Metadata = { title: "面试准备" };

const PILL: Record<QStatus, string> = {
  ready: "bg-ink text-paper",
  reviewing: "bg-clay text-paper",
  todo: "border border-line-strong text-subtle",
};

function QProgress({ counts }: { counts: QCounts }) {
  const total = counts.ready + counts.reviewing + counts.todo || 1;
  return (
    <div className="space-y-3">
      <p className="font-mono text-sm uppercase tracking-wider text-subtle">
        已掌握 {counts.ready} · 复习中 {counts.reviewing} · 待准备 {counts.todo}
      </p>
      <div className="flex h-1.5 overflow-hidden rounded-full bg-line">
        <div className="bg-ink" style={{ width: `${(counts.ready / total) * 100}%` }} />
        <div className="bg-clay" style={{ width: `${(counts.reviewing / total) * 100}%` }} />
      </div>
    </div>
  );
}

// 面试准备：按领域组织的高频题，关联学习路线、笔记与题库。content/interview.yaml 中 published: false 时不公开。
export default function InterviewPage() {
  if (!interviewPublished()) notFound();
  const { sections, counts } = getInterview();

  return (
    <div className="mx-auto w-full max-w-[1280px] px-6 pt-10 md:px-10 md:pt-16">
      <header className="mb-12 grid gap-6 md:grid-cols-[1fr_1.2fr] md:items-end">
        <h1 className="text-5xl font-semibold tracking-tight md:text-7xl">面试准备</h1>
        <p className="font-serif text-xl leading-relaxed text-ink-2 md:text-2xl">
          按技术方向整理的高频面试题，每道题关联学习路线、自己的笔记与题库。
        </p>
      </header>

      <div className="mb-10 grid gap-6 rounded-2xl bg-card p-6 md:grid-cols-[1fr_1fr] md:items-end md:p-8">
        <QProgress counts={counts} />
        <p className="text-sm leading-6 text-muted md:text-right">
          标记“已掌握”的标准：不看资料，3 分钟内讲清原理、举出例子、说出取舍。真实面经以牛客与 CodeTop 为主要来源。
        </p>
      </div>

      <nav className="mb-16 flex flex-wrap gap-2 text-sm">
        {sections.map((s) => (
          <a key={s.id} href={`#${s.id}`} className="rounded-full border border-line-strong px-3 py-1 text-ink-2 hover:bg-card">
            {s.title} <span className="font-mono text-xs text-subtle">{s.questions.length}</span>
          </a>
        ))}
      </nav>

      <div className="space-y-14">
        {sections.map((s) => (
          <section key={s.id} id={s.id} className="grid scroll-mt-8 gap-6 border-t border-line-strong pt-8 md:grid-cols-[17rem_1fr] md:gap-10">
            <div className="space-y-4">
              <h2 className="text-2xl font-semibold tracking-tight">{s.title}</h2>
              <p className="font-mono text-xs text-subtle">
                已掌握 {s.counts.ready} · 复习中 {s.counts.reviewing} · 待准备 {s.counts.todo}
              </p>
              {s.relates.length > 0 && (
                <div className="text-sm">
                  <p className="mb-1.5 text-subtle">学习路线</p>
                  <ul className="space-y-1">
                    {s.relates.map((r) => (
                      <li key={r.stage.id}>
                        <Link href={r.href} className="text-ink-2 underline decoration-line-strong underline-offset-4 hover:decoration-clay">
                          {r.stage.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {s.resources.length > 0 && (
                <div className="text-sm">
                  <p className="mb-1.5 text-subtle">题库与资料</p>
                  <ul className="space-y-1">
                    {s.resources.map((r) => (
                      <li key={r.id}>
                        {r.url ? (
                          <a href={r.url} className="text-ink-2 hover:text-ink">
                            {r.title} ↗
                          </a>
                        ) : (
                          <Link href={`/shelf#${r.id}`} className="text-ink-2 hover:text-ink">
                            {r.title}
                          </Link>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
            <ul className="divide-y divide-line border-y border-line">
              {s.questions.map((q) => (
                <li key={q.q} className="flex gap-4 py-3.5">
                  <span className={`mt-0.5 inline-flex w-14 shrink-0 justify-center self-start rounded-full px-2 py-0.5 text-xs ${PILL[q.status]}`}>
                    {Q_STATUS[q.status]}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className={q.status === "todo" ? "text-ink-2" : "font-medium"}>{q.q}</p>
                    {q.posts.length > 0 && (
                      <p className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                        {q.posts.map((p) => (
                          <Link key={p.slug} href={`/blog/${p.slug}`} className="text-muted underline decoration-line-strong underline-offset-4 hover:text-ink hover:decoration-clay">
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
  );
}
