"use client";

import { useEffect, useRef } from "react";

// 首屏底部的滚动提示（一个鼠标轮廓，里面的小点反复下落），点击滚到第一个分区；页面一滚动就淡出。
export function ScrollHint({ target, label }: { target: string; label: string }) {
  const ref = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onScroll = () => el.toggleAttribute("data-hidden", window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <a ref={ref} href={target} className="scroll-hint fade-in hidden md:block" style={{ "--t": "1600ms" } as React.CSSProperties}>
      <span className="sr-only">{label}</span>
    </a>
  );
}
