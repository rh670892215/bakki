// "岸"主视觉的波形：地平线下的一组水纹线。服务端渲染的静态 SVG 与客户端的 canvas 动画共用这份计算，
// 因此首屏（脚本加载前）与动画的第一帧完全一致，不会跳动。
//
// 透视：越靠近地平线（t → 0）线越密、越平、波长越短；越靠近观者（t → 1）线越疏、起伏越大。

export type WaveLine = {
  t: number; // 0 = 地平线，1 = 近岸
  y: number; // 基线纵坐标（相对高度）
  amp: number; // 振幅（相对高度）
  k1: number; // 主波波数
  k2: number; // 次波波数
  p1: number; // 相位
  p2: number;
  v1: number; // 相位速度（弧度 / 秒），两组波反向行进
  v2: number;
  alpha: number;
  width: number;
};

const COUNT = 30;

export const WAVE_LINES: WaveLine[] = Array.from({ length: COUNT }, (_, i) => {
  const t = i / (COUNT - 1);
  return {
    t,
    y: 0.015 + 0.985 * Math.pow(t, 1.85),
    // 振幅始终小于相邻两条线的间距：线与线只是靠近，几乎不交叉，水面才显得平静
    amp: 0.0015 + 0.027 * Math.pow(t, 1.7),
    k1: (3.4 - 2.2 * t) * Math.PI * 2,
    k2: (7.9 - 4.6 * t) * Math.PI * 2,
    p1: i * 1.37,
    p2: i * 2.11 + 0.6,
    v1: 0.16 + 0.34 * t,
    v2: -(0.11 + 0.23 * t),
    alpha: 0.16 + 0.5 * Math.pow(t, 0.85),
    width: 0.6 + 0.55 * t,
  };
});

// x ∈ [0, 1]（相对宽度），返回相对高度的纵坐标。aspect = 宽 / 高：波长按高度计量，宽屏上不会被横向拉长。
export function waveY(line: WaveLine, x: number, time: number, aspect: number): number {
  const u = (x * aspect) / 3;
  return (
    line.y +
    line.amp * (0.62 * Math.sin(line.k1 * u + line.p1 + line.v1 * time) + 0.38 * Math.sin(line.k2 * u + line.p2 + line.v2 * time))
  );
}

// 静态 SVG 用的路径（time = 0）。viewBox 为 width × height。
export function wavePath(line: WaveLine, width: number, height: number): string {
  const aspect = width / height;
  const step = 6;
  let d = "";
  for (let x = 0; x <= width; x += step) {
    d += `${x === 0 ? "M" : "L"}${x} ${(waveY(line, x / width, 0, aspect) * height).toFixed(1)}`;
  }
  return d;
}
