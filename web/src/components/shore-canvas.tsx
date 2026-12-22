"use client";

import { useEffect, useRef } from "react";
import { WAVE_LINES, waveY } from "@/components/shore-math";

// 水纹动画：缓慢行进的波线；鼠标经过时，附近的水面会微微隆起。
// 离开视口时暂停；用户偏好"减少动态效果"时只画一帧静态画面。
export function ShoreCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ink = getComputedStyle(canvas).color; // 线条取当前文字色（墨色），不在脚本里写死颜色
    const pointer = { x: 0, y: 0, strength: 0, target: 0 };
    const startedAt = performance.now();
    let width = 0;
    let height = 0;
    let dpr = 1;
    let raf = 0;
    let visible = true;

    const draw = (now: number) => {
      const time = reduce ? 0 : (now - startedAt) / 1000;
      pointer.strength += (pointer.target - pointer.strength) * 0.06;
      const aspect = width / height;
      const step = Math.max(5, width / 240);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.strokeStyle = ink;
      ctx.lineJoin = "round";

      for (const line of WAVE_LINES) {
        const lift = pointer.strength * (5 + 30 * line.t);
        const dy = line.y * height - pointer.y;
        ctx.globalAlpha = line.alpha;
        ctx.lineWidth = line.width;
        ctx.beginPath();
        for (let x = -step, first = true; x <= width + step; x += step, first = false) {
          let y = waveY(line, x / width, time, aspect) * height;
          if (lift > 0.01) {
            const dx = x - pointer.x;
            y -= lift * Math.exp(-(dx * dx + dy * dy) / 26000);
          }
          if (first) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    };

    const loop = (now: number) => {
      draw(now);
      raf = visible && !reduce ? requestAnimationFrame(loop) : 0;
    };
    const start = () => {
      if (!raf) raf = requestAnimationFrame(loop);
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      if (reduce) draw(startedAt);
      canvas.parentElement?.setAttribute("data-live", ""); // 静态 SVG 随之隐藏
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      // 在画面内、或紧贴地平线上方时生效
      pointer.target = pointer.x >= 0 && pointer.x <= rect.width && pointer.y >= -80 && pointer.y <= rect.height ? 1 : 0;
    };

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
    const intersectionObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
    });
    intersectionObserver.observe(canvas);
    if (!reduce) window.addEventListener("pointermove", onPointerMove, { passive: true });

    resize();
    start();

    return () => {
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
    };
  }, []);

  return <canvas ref={ref} className="absolute inset-0 h-full w-full text-ink" aria-hidden />;
}
