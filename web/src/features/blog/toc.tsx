"use client";

import { useEffect, useState } from "react";
import type { TocItem } from "./markdown";

// 文章目录：随滚动高亮当前所在的小节
export function Toc({ items }: { items: TocItem[] }) {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const headings = items.map((item) => document.getElementById(item.id)).filter((el): el is HTMLElement => el !== null);
    if (headings.length === 0) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      // 当前小节 = 最后一个已经滚过视口顶部附近的标题
      let current: string | null = null;
      for (const heading of headings) {
        if (heading.getBoundingClientRect().top > 140) break;
        current = heading.id;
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
    <nav aria-label="目录" className="text-[0.8125rem]">
      <p className="eyebrow mb-4">目录</p>
      <ul className="border-l border-line">
        {items.map((item) => {
          const current = item.id === active;
          return (
            <li key={item.id}>
              <a
                href={`#${item.id}`}
                aria-current={current ? "location" : undefined}
                className={`-ml-px block border-l py-1.5 leading-snug transition-colors duration-200 ${item.depth === 3 ? "pl-7" : "pl-4"} ${
                  current ? "border-seal text-ink" : `border-transparent hover:text-ink ${item.depth === 2 ? "text-muted" : "text-subtle"}`
                }`}
              >
                {item.text}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
