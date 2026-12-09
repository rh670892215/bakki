import type { Metadata } from "next";
import Link from "next/link";
import { Progress, Roadmap } from "@/features/learn/roadmap";
import { getTrack, TRACK_IDS, type TrackId } from "@/features/learn/tracks";

// 技术学习 = 后端 + 前端两条路线（页内切换）；AI 学习单独成页。三者共用同一套路线图组件。
export const dynamicParams = false;

export function generateStaticParams() {
  return TRACK_IDS.map((track) => ({ track }));
}

const isTech = (id: TrackId) => id !== "ai";

export async function generateMetadata({ params }: PageProps<"/learn/[track]">): Promise<Metadata> {
  const { track } = await params;
  const t = getTrack(track as TrackId);
  return { title: isTech(t.id) ? `技术学习 · ${t.title}` : "AI 学习", description: t.summary };
}

const TECH_TABS: { id: TrackId; label: string }[] = [
  { id: "backend", label: "后端" },
  { id: "frontend", label: "前端" },
];

export default async function LearnPage({ params }: PageProps<"/learn/[track]">) {
  const { track: id } = await params;
  const track = getTrack(id as TrackId);
  const tech = isTech(track.id);

  return (
    <div className="mx-auto w-full max-w-[1280px] px-6 pt-10 md:px-10 md:pt-16">
      <header className="mb-12 grid gap-8 md:grid-cols-[1fr_1.2fr] md:items-end">
        <div className="space-y-6">
          <h1 className="text-5xl font-semibold tracking-tight md:text-7xl">{tech ? "技术学习" : "AI 学习"}</h1>
          {tech && (
            <nav className="inline-flex overflow-hidden rounded-lg border border-line-strong text-sm">
              {TECH_TABS.map((tab) => (
                <Link
                  key={tab.id}
                  href={`/learn/${tab.id}`}
                  aria-current={tab.id === track.id ? "page" : undefined}
                  className={`border-r border-line-strong px-4 py-1.5 last:border-r-0 ${
                    tab.id === track.id ? "bg-ink text-paper" : "bg-card-2 text-ink-2 hover:bg-card"
                  }`}
                >
                  {tab.label}
                </Link>
              ))}
            </nav>
          )}
        </div>
        <p className="font-serif text-xl leading-relaxed text-ink-2 md:text-2xl">{track.summary}</p>
      </header>

      <div className="mb-16 grid gap-6 rounded-2xl bg-card p-6 md:grid-cols-[1fr_1fr] md:items-end md:p-8">
        <Progress counts={track.counts} />
        <p className="text-sm leading-6 text-muted md:text-right">
          路线依据：
          {track.basis.map((b, i) => (
            <span key={b.url}>
              {i > 0 && " · "}
              <a href={b.url} className="underline decoration-line-strong underline-offset-4 hover:text-ink">
                {b.label}
              </a>
            </span>
          ))}
        </p>
      </div>

      <Roadmap track={track} />
    </div>
  );
}
