import { ApiStatusList } from "@/components/api-status";
import { Seal } from "@/components/seal";
import { ShoreCanvas } from "@/components/shore-canvas";
import { WAVE_LINES, wavePath } from "@/components/shore-math";
import { site } from "@/config/site";

const VIEW_W = 1200;
const VIEW_H = 300;

// 首页主视觉：字标立在一条贯穿全屏的地平线上，线下是缓慢起伏的水面，向下渐隐成纸面——"岸"。
// 文案只有站名的释义（bakki 的词源）；站主的一句话介绍取自 site.tagline，留空则不显示。
export function HeroShore({ since }: { since?: string }) {
  return (
    <section aria-label={site.title}>
      <div className="shell pt-8 md:pt-14">
        <div className="eyebrow flex justify-between gap-6">
          <span>个人网站</span>
          {since && <span>自 {since} 年</span>}
        </div>

        <div className="mt-12 grid gap-x-10 gap-y-8 md:mt-20 lg:grid-cols-12 lg:items-end">
          <div className="flex items-end gap-[3%] lg:col-span-8">
            {/* bakki 五个字母都没有下伸部分，行盒底边压到基线上，字就"立"在地平线上 */}
            {/* 窄屏单栏：字标占满一行；宽屏与右侧释义并排，按视口宽度缩放并封顶 */}
            <h1 className="display -mb-[0.115em] text-[min(31vw,18rem)] leading-[0.8] tracking-[-0.045em] lg:text-[min(23vw,20rem)]">{site.name}</h1>
            <Seal title="岸" className="w-[min(10vw,5.25rem)] shrink-0 lg:w-[min(6.5vw,5.25rem)]" />
          </div>

          <div className="pb-6 lg:col-span-4 lg:pb-9">
            <dl className="font-serif text-lg leading-relaxed text-ink-2 md:text-xl">
              <dt className="mb-1.5 flex flex-wrap items-baseline gap-x-3">
                <span className="text-2xl text-ink md:text-[1.7rem]">bakki</span>
                <span className="italic text-muted">n.</span>
                <span className="eyebrow">古诺尔斯语</span>
              </dt>
              <dd className="flex gap-3">
                <span className="font-mono text-xs leading-[2.4] text-subtle">1</span>
                <span>岸。与英语 bank 同源。</span>
              </dd>
              <dd className="flex gap-3">
                <span className="font-mono text-xs leading-[2.4] text-subtle">2</span>
                <span>地平线上堆起的云。</span>
              </dd>
            </dl>
            {site.tagline && <p className="mt-6 border-t border-line pt-5 leading-7 text-ink-2">{site.tagline}</p>}
          </div>
        </div>
      </div>

      {/* 地平线与水面：贯穿整个视口宽度 */}
      <div className="group relative h-[clamp(13rem,34vh,24rem)] border-t border-ink [mask-image:linear-gradient(to_bottom,#000_45%,transparent_96%)]">
        <svg
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full text-ink transition-opacity duration-500 group-data-[live]:opacity-0"
          aria-hidden
        >
          {WAVE_LINES.map((line) => (
            <path
              key={line.t}
              d={wavePath(line, VIEW_W, VIEW_H)}
              fill="none"
              stroke="currentColor"
              strokeOpacity={line.alpha}
              strokeWidth={line.width}
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </svg>
        <ShoreCanvas />
      </div>

      <div className="shell -mt-4 flex flex-wrap items-center justify-between gap-x-10 gap-y-3">
        <ApiStatusList />
        <p className="eyebrow hidden sm:block">实时运行状态 · Caddy → Go → PostgreSQL</p>
      </div>
    </section>
  );
}
