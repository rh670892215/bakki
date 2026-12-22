"use client";

import { useEffect } from "react";
import { MoonIcon, SunIcon } from "@/components/icons";
import { THEME_KEY as KEY } from "@/components/theme-script";

const systemDark = () => window.matchMedia("(prefers-color-scheme: dark)").matches;

// 主题切换：默认跟随系统；点击后记住选择。如果选择恰好与系统一致，就清掉记录，回到"跟随系统"。
// 切换时从按钮位置向外做一次圆形揭开（View Transitions；不支持或用户偏好减少动效时直接切换）。
// 图标用 dark: 变体显示与隐藏，组件本身没有状态，所以不存在服务端与客户端渲染不一致的问题。
export function ThemeToggle() {
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      if (!localStorage.getItem(KEY)) document.documentElement.classList.toggle("dark", media.matches);
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  const toggle = (e: React.MouseEvent) => {
    const root = document.documentElement;
    const next = !root.classList.contains("dark");
    const apply = () => root.classList.toggle("dark", next);
    try {
      if (next === systemDark()) localStorage.removeItem(KEY);
      else localStorage.setItem(KEY, next ? "dark" : "light");
    } catch {
      // 隐私模式下 localStorage 可能不可用：只切换当前页面
    }

    if (!document.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      apply();
      return;
    }
    const x = e.clientX;
    const y = e.clientY;
    const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    document.startViewTransition(apply).ready.then(() => {
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 480, easing: "ease-in-out", pseudoElement: "::view-transition-new(root)" },
      );
    });
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="切换明暗主题"
      className="grid h-8 w-7 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-surface-2 hover:text-fg sm:w-8"
    >
      <span className="grid place-items-center dark:hidden">
        <MoonIcon />
      </span>
      <span className="hidden place-items-center dark:grid">
        <SunIcon />
      </span>
    </button>
  );
}

