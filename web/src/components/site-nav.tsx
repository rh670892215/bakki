"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CommandPalette } from "@/components/command-palette";
import { ThemeToggle } from "@/components/theme-toggle";
import type { NavItem } from "@/config/site";

const pad = (n: number) => String(n).padStart(2, "0");
const step = (i: number) => ({ "--i": i }) as React.CSSProperties;

// 页眉的客户端部分。形式与交互借鉴自 v4.brittanychiang.com：
// - 左边头像（回首页），右边带编号的等宽导航，再右边是搜索与主题切换；载入时导航项逐个落入。
// - 离开页面顶部后页眉变矮并垫上半透明底色；向下滚动时收起，向上滚动时再出现。
//   滚动状态直接写到 DOM 属性上（不走 React 状态），样式在 globals.css 的 .site-header。
// - 窄屏上导航收进右侧的抽屉菜单：汉堡按钮变叉，页面其余部分变模糊；Esc、点击空白处或点链接都会关闭。
export function HeaderShell({ items, avatar, author }: { items: NavItem[]; avatar: string; author: string }) {
  const pathname = usePathname();
  const header = useRef<HTMLElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const drawer = useRef<HTMLElement>(null);
  const [open, setOpen] = useState(false);
  const active = items.find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`))?.href;

  useEffect(() => {
    const el = header.current;
    if (!el) return;
    let lastY = window.scrollY;
    let ticking = false;
    const update = () => {
      ticking = false;
      const y = Math.max(window.scrollY, 0);
      el.toggleAttribute("data-scrolled", y > 50);
      if (Math.abs(y - lastY) < 8) return;
      el.dataset.dir = y > lastY ? "down" : "up";
      lastY = y;
    };
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    document.body.dataset.menuOpen = "";
    drawer.current?.querySelector<HTMLElement>("a")?.focus();
    const close = () => setOpen(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      close();
      button.current?.focus();
    };
    const wide = window.matchMedia("(min-width: 48rem)");
    window.addEventListener("keydown", onKey);
    wide.addEventListener("change", close);
    return () => {
      delete document.body.dataset.menuOpen;
      window.removeEventListener("keydown", onKey);
      wide.removeEventListener("change", close);
    };
  }, [open]);

  return (
    <>
      <header ref={header} className="site-header" data-menu={open ? "" : undefined}>
        <Link
          href="/"
          aria-label={`${author} 的首页`}
          onClick={() => setOpen(false)}
          className="fade-in block rounded-md border border-accent-text transition-[transform,box-shadow] duration-250 ease-swift hover:-translate-x-[3px] hover:-translate-y-[3px] hover:shadow-[3px_3px_0_0_var(--accent-text)]"
        >
          <Image src={avatar} alt="" width={80} height={80} priority className="h-9 w-9 rounded-[5px] md:h-10 md:w-10" />
        </Link>

        <div className="flex items-center">
          <nav aria-label="主导航" className="hidden md:block">
            <ol className="flex items-center">
              {items.map((item, i) => (
                <li key={item.href} className="fade-down mx-[0.1875rem] lg:mx-[0.3125rem]" style={step(i)}>
                  <Link href={item.href} data-n={pad(i + 1)} aria-current={item.href === active ? "page" : undefined} className="nav-link">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ol>
          </nav>
          <div className="fade-down flex items-center md:ml-3" style={step(items.length)}>
            <CommandPalette />
            <ThemeToggle />
          </div>
          <button
            ref={button}
            type="button"
            aria-label={open ? "关闭菜单" : "打开菜单"}
            aria-expanded={open}
            aria-controls="site-drawer"
            onClick={() => setOpen((v) => !v)}
            className="hamburger ml-1 md:hidden"
          >
            <span className="hamburger-box">
              <span className="hamburger-inner" />
            </span>
          </button>
        </div>
      </header>

      {open && <div className="fixed inset-0 z-50 md:hidden" onClick={() => setOpen(false)} aria-hidden />}
      <aside ref={drawer} id="site-drawer" className="drawer md:hidden" data-open={open ? "" : undefined} inert={!open}>
        <nav aria-label="主导航（菜单）" className="w-full">
          <ol>
            {items.map((item, i) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  data-n={pad(i + 1)}
                  aria-current={item.href === active ? "page" : undefined}
                  onClick={() => setOpen(false)}
                  className="drawer-link"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ol>
        </nav>
      </aside>
    </>
  );
}
