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
    <div className="shell">
      <PageHead index={navIndex("/learn")} en={`Roadmap · ${track.id}`} title={track.title} lead={track.summary} />

      <div className="mt-14 md:mt-20">
        <LearnTabs current={`/learn/${track.id}`} />
      </div>

      <div className="mt-10 grid gap-x-10 gap-y-8 pb-14 md:pb-20 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <Progress counts={track.counts} />
        </div>
        <div className="text-sm leading-7 text-muted lg:col-span-6 lg:col-start-7">
          <p className="eyebrow mb-2">路线依据</p>
          <ul className="space-y-1">
            {track.basis.map((b) => (
              <li key={b.url}>
                <a href={b.url} className="u-link inline-flex items-center gap-1.5">
                  {b.label}
                  <ArrowUpRight />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <nav aria-label="阶段" className="-mt-4 flex flex-wrap gap-x-6 gap-y-1 pb-14 text-sm md:-mt-8 md:pb-20">
        {track.stages.map((stage, i) => (
          <a key={stage.id} href={`#${stage.id}`} className="group py-1 text-muted transition-colors hover:text-ink">
            <span className="mr-1.5 font-mono text-[0.6875rem] text-subtle">{String(i + 1).padStart(2, "0")}</span>
            <span className="decoration-seal decoration-1 underline-offset-[0.3em] group-hover:underline">{stage.title}</span>
          </a>
        ))}
      </nav>

      <Roadmap track={track} />
    </div>
  );
}
