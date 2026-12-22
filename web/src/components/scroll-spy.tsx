"use client";

import { useEffect, useState } from "react";

export type SpyItem = { id: string; text: string; depth?: number; note?: string };

// 页内导航：一列等宽小字的链接，随滚动高亮当前所在的小节（左边的竖线变成强调色）。
// 文章目录、学习路线的阶段、面试题的分区共用。样式在 globals.css 的 .spy-link。
export function ScrollSpy({ items, label, title }: { items: SpyItem[]; label: string; title?: string }) {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const targets = items.map((item) => document.getElementById(item.id)).filter((el): el is HTMLElement => el !== null);
    if (targets.length === 0) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      // 当前小节 = 最后一个已经滚过视口顶部附近的标题
      let current: string | null = null;
      for (const target of targets) {
        if (target.getBoundingClientRect().top > 160) break;
        current = target.id;
      }
      setActive(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [items]);

  if (items.length === 0) return null;
  return (
    <nav aria-label={label}>
      {title && <p className="eyebrow mb-4">{title}</p>}
      <ul>
        {items.map((item) => (
          <li key={item.id}>
            <a href={`#${item.id}`} aria-current={item.id === active ? "location" : undefined} className={`spy-link ${item.depth === 3 ? "!pl-8" : ""}`}>
              <span className="min-w-0 flex-1">{item.text}</span>
              {item.note && <span className="shrink-0 opacity-70">{item.note}</span>}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
