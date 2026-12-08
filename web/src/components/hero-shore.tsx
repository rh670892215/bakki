import { ApiStatusChips } from "@/components/api-status";

// "岸"视觉面板：程序生成的水波线在深色面板上缓慢漂移。每条线周期 600，路径长 1800，
// 向左平移一个周期即无缝循环；颜色由一层静态渐变以 multiply 混合着色，因此线条移动时色彩分布不变。
const WIDTH = 1200;
const HEIGHT = 480;
const PERIOD = 600;

function wavePath(baseY: number, amplitude: number, phase: number, harmonic: number): string {
  const points: string[] = [];
  for (let x = 0; x <= PERIOD * 3; x += 12) {
    const t = (x / PERIOD) * Math.PI * 2;
    const y = baseY + amplitude * Math.sin(t + phase) + amplitude * 0.35 * Math.sin(harmonic * t + phase * 1.7);
    points.push(`${x === 0 ? "M" : "L"}${x} ${y.toFixed(1)}`);
  }
  return points.join(" ");
}

const LINES = Array.from({ length: 16 }, (_, i) => {
  const depth = i / 15; // 0 = 远处（上方，平缓）→ 1 = 近岸（下方，起伏大）
  return {
    d: wavePath(150 + i * 19 + depth * depth * 40, 3 + depth * 16, i * 0.9, (i % 3) + 2),
    opacity: 0.18 + depth * 0.55,
    width: 0.6 + depth * 0.9,
    duration: 90 - depth * 50,
  };
});

export function HeroShore() {
  return (
    <div className="relative overflow-hidden rounded-xl bg-night">
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        preserveAspectRatio="xMidYMid slice"
        className="block aspect-[4/3] w-full sm:aspect-[2/1] lg:aspect-[5/2]"
        aria-hidden
      >
        <defs>
          <linearGradient id="shore-tint" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#c4613f" />
            <stop offset="0.45" stopColor="#ebdbbc" />
            <stop offset="1" stopColor="#87867f" />
          </linearGradient>
          <radialGradient id="shore-glow" cx="0.18" cy="0.62" r="0.5">
            <stop offset="0" stopColor="#c4613f" stopOpacity="0.28" />
            <stop offset="1" stopColor="#c4613f" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width={WIDTH} height={HEIGHT} fill="url(#shore-glow)" />
        {LINES.map((line, i) => (
          <g key={i} className="shore-wave" style={{ animationDuration: `${line.duration}s` }}>
            <path d={line.d} fill="none" stroke="#fff" strokeOpacity={line.opacity} strokeWidth={line.width} />
          </g>
        ))}
        <rect width={WIDTH} height={HEIGHT} fill="url(#shore-tint)" style={{ mixBlendMode: "multiply" }} />
      </svg>

      <p className="absolute right-5 top-5 max-w-[16rem] text-right font-serif text-sm leading-relaxed text-on-night-muted sm:right-8 sm:top-7">
        bakki — 古诺尔斯语里的“岸”，
        <br />
        也指地平线上堆起的云。
      </p>
      <div className="absolute bottom-5 left-5 right-5 space-y-3 sm:bottom-7 sm:left-8">
        <p className="font-mono text-xs uppercase tracking-widest text-on-night-muted">bakki.art · 实时运行状态</p>
        <ApiStatusChips />
      </div>
    </div>
  );
}
