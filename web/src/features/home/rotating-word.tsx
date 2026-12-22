"use client";

import { useEffect, useState } from "react";

// 首屏的轮换词，借鉴自 hamishw.com：每隔几秒换一个词，换的时候一块强调色从左盖上、再向右揭开，
// 旧词在色块盖住时消失，新词在色块揭开时出现。动画写在 globals.css 的 .wipe。
// 这段只是视觉效果（aria-hidden）：完整的句子由页面另外提供给读屏软件。
export function RotatingWord({ words, interval = 5000, delay = 0 }: { words: string[]; interval?: number; delay?: number }) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (words.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setIndex((i) => i + 1), interval);
    return () => window.clearInterval(timer);
  }, [words.length, interval]);

  const current = words[index % words.length];
  const previous = index > 0 ? words[(index - 1) % words.length] : null;
  return (
    // key 变化让整个节点重建，CSS 动画从头播放；第一次出现时带上进场延迟
    <span key={index} aria-hidden className="wipe-box" style={{ "--delay": `${index === 0 ? delay : 0}ms` } as React.CSSProperties}>
      {previous && <span className="wipe-old">{previous}</span>}
      <span className="wipe-new">{current}</span>
    </span>
  );
}
