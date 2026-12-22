import type { Metadata } from "next";
import { ArrowUpRight } from "@/components/icons";
import { navIndex } from "@/components/nav";
import { ScrollSpy } from "@/components/scroll-spy";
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
      <div className="wrap">
        <PageHead index={navIndex("/learn")} en={`Roadmap · ${track.id}`} title={track.title} lead={track.summary}>
          <LearnTabs current={`/learn/${track.id}`} />
        </PageHead>

        <section className="grid items-start gap-x-16 gap-y-8 pb-6 pt-14 md:grid-cols-[20rem_1fr]" data-reveal>
          <Progress counts={track.counts} />
          <p className="flex flex-wrap gap-x-5 gap-y-1 text-[0.9375rem] leading-7 text-muted">
            <span className="font-mono text-[0.8125rem] text-subtle">路线依据</span>
            {track.basis.map((b) => (
              <a key={b.url} href={b.url} className="link inline-flex items-center gap-1">
                {b.label}
                <ArrowUpRight />
              </a>
            ))}
          </p>
        </section>

        {/* 左边是随滚动高亮的阶段导航（宽屏），右边是逐个阶段的主题列表 */}
        <div className="grid gap-x-16 pb-10 pt-16 lg:grid-cols-[15rem_minmax(0,1fr)]">
          <aside className="hidden lg:block">
            <div className="sticky top-28 max-h-[calc(100vh-9rem)] overflow-y-auto">
              <ScrollSpy
                label="阶段"
                title="阶段"
                items={track.stages.map((stage) => ({ id: stage.id, text: stage.title, note: `${stage.counts.done}/${stage.topics.length}` }))}
              />
            </div>
          </aside>
          <Roadmap track={track} />
        </div>
      </div>
    </div>
  );
}
