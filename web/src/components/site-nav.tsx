"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import type { NavItem } from "@/config/site";

// 主导航：胶囊里的文字链接，当前页下面有一块会滑动的底色。
// 滑块的位置直接写到 DOM 样式上（不走 React 状态），窗口或字体变化时重新测量。
export function SiteNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  const nav = useRef<HTMLElement>(null);
  const pill = useRef<HTMLSpanElement>(null);
  const active = items.find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`))?.href;

  useEffect(() => {
    const place = () => {
      const current = nav.current?.querySelector<HTMLElement>('[aria-current="page"]');
      if (!pill.current) return;
      if (!current) {
        pill.current.style.opacity = "0";
        return;
      }
      pill.current.style.opacity = "1";
      pill.current.style.width = `${current.offsetWidth}px`;
      pill.current.style.transform = `translateX(${current.offsetLeft}px)`;
    };
    place();
    const observer = new ResizeObserver(place);
    if (nav.current) observer.observe(nav.current);
    return () => observer.disconnect();
  }, [active]);

  return (
    <nav
      ref={nav}
      aria-label="主导航"
      className="relative flex min-w-0 items-center overflow-x-auto text-[0.8125rem] [scrollbar-width:none] sm:text-sm [&::-webkit-scrollbar]:hidden"
    >
      <span
        ref={pill}
        aria-hidden
        className="absolute left-0 top-0 h-full rounded-full bg-surface-2 opacity-0 transition-[transform,width,opacity] duration-300 ease-swift"
      />
      {items.map((item) => {
        const current = item.href === active;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={current ? "page" : undefined}
            className={`relative shrink-0 rounded-full px-1.5 py-1.5 transition-colors duration-200 sm:px-3 ${
              current ? "font-medium text-fg" : "text-muted hover:text-fg"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
