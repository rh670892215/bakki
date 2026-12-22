"use client";

import { useEffect, useRef } from "react";

// 解码文字：先显示一串乱码，再从左到右逐字"解"出原文。借鉴自 hamishw.com 的 DecoderText。
// 进度由一根弹簧驱动（刚度 8、阻尼 5），所以长短不同的文字耗时相近，结尾有一点减速。
// 乱码的字宽与原字一致（汉字用片假名，拉丁字符用拉丁字符），解码过程中版面不会抖动。
// 原文始终在一个只给读屏软件的节点里；开启"减少动态效果"时直接显示原文。
const WIDE = "アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン";
const NARROW = "abcdefghijklmnopqrstuvwxyz0123456789<>/{}[]#$%&*+=";
const STIFFNESS = 8;
const DAMPING = 5;

const pick = (set: string) => set[Math.floor(Math.random() * set.length)];
const scramble = (ch: string) => (ch.trim() === "" ? ch : ch.charCodeAt(0) > 0x2e7f ? pick(WIDE) : pick(NARROW));

export function DecoderText({ text, delay = 0, className = "" }: { text: string; delay?: number; className?: string }) {
  const root = useRef<HTMLSpanElement>(null);
  const out = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = root.current;
    const target = out.current;
    if (!el || !target) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.dataset.run = "";
      return;
    }

    const chars = [...text];
    const glyphs = chars.map(scramble);
    const solved = document.createTextNode("");
    const pending = document.createElement("span");
    pending.className = "decoder-glyph";
    let position = 0;
    let velocity = 0;
    let last = 0;
    let frame = 0;
    let timer = 0;

    const step = (now: number) => {
      const dt = Math.min((now - last) / 1000, 1 / 30);
      last = now;
      velocity += (STIFFNESS * (chars.length - position) - DAMPING * velocity) * dt;
      position += velocity * dt;
      if (Math.abs(chars.length - position) < 0.02 && Math.abs(velocity) < 0.05) {
        target.textContent = text;
        return;
      }
      // 第 i 个字在进度超过 i 时解出（和参考实现一致）
      const done = Math.max(0, Math.min(chars.length, Math.ceil(position)));
      // 进度的小数部分在前半段时换一批乱码，后半段保持不变：乱码是一阵一阵跳的，不是每帧都变
      if (position % 1 < 0.5) for (let i = done; i < chars.length; i++) glyphs[i] = scramble(chars[i]);
      solved.data = chars.slice(0, done).join("");
      pending.textContent = glyphs.slice(done).join("");
      frame = requestAnimationFrame(step);
    };

    const start = () => {
      pending.textContent = glyphs.join("");
      target.replaceChildren(solved, pending);
      el.dataset.run = "";
      last = performance.now();
      frame = requestAnimationFrame(step);
    };

    const inView = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      inView.disconnect();
      timer = window.setTimeout(start, delay);
    });
    inView.observe(el);

    return () => {
      inView.disconnect();
      window.clearTimeout(timer);
      cancelAnimationFrame(frame);
      target.textContent = text;
    };
  }, [text, delay]);

  return (
    <span ref={root} className={`decoder ${className}`}>
      <span className="sr-only">{text}</span>
      <span ref={out} aria-hidden className="decoder-out">
        {text}
      </span>
    </span>
  );
}
