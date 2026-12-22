import type { Metadata } from "next";
import { ArrowUpRight } from "@/components/icons";
import { navIndex } from "@/components/nav";
import { PageHead } from "@/components/section-label";
import { pageMeta } from "@/config/meta";
import { LearnTabs } from "@/features/learn/learn-tabs";
import { Progress, Roadmap } from "@/features/learn/roadmap";
import { getTrack, TRACK_IDS, type TrackId } from "@/features/learn/tracks";

// 学习 = 计划（/learn）+ 前端 + 后端 + AI 四个页签；三条路线共用同一套路线图组件。
export const dynamicParams = false;

export function generateStaticParams() {
  return TRACK_IDS.map((track) => ({ track }));
}

export async function generateMetadata({ params }: PageProps<"/learn/[track]">): Promise<Metadata> {
  const { track } = await params;
  const t = getTrack(track as TrackId);
  return pageMeta({ title: `学习路线 · ${t.title}`, description: t.summary, path: `/learn/${t.id}` });
}

export default async function LearnPage({ params }: PageProps<"/learn/[track]">) {
  const { track: id } = await params;
  const track = getTrack(id as TrackId);

  return (
    <div>
      <PageHead index={navIndex("/learn")} en={`Roadmap · ${track.id}`} title={track.title} lead={track.summary}>
        <LearnTabs current={`/learn/${track.id}`} />
      </PageHead>

      <section className="band border-t border-line py-8">
        <Progress counts={track.counts} />
        <p className="mt-5 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
          <span className="text-subtle">路线依据</span>
          {track.basis.map((b) => (
            <a key={b.url} href={b.url} className="u-link inline-flex items-center gap-1">
              {b.label}
              <ArrowUpRight />
            </a>
          ))}
        </p>
        <nav aria-label="阶段" className="mt-6 flex flex-wrap gap-1.5 text-[0.8125rem]">
          {track.stages.map((stage, i) => (
            <a
              key={stage.id}
              href={`#${stage.id}`}
              className="rounded-full border border-line px-2.5 py-1 text-muted transition-colors hover:border-line-strong hover:text-fg"
            >
              <span className="mr-1.5 font-mono text-[0.6875rem] text-subtle">{String(i + 1).padStart(2, "0")}</span>
              {stage.title}
            </a>
          ))}
        </nav>
      </section>

      <Roadmap track={track} />
    </div>
  );
}
