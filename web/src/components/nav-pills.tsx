"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { NavItem } from "@/config/site";

// 当前路径命中的导航项：所有前缀中取最长的一个（例如 /learn/ai 属于"AI 学习"，而不是"技术学习"）
function activeHref(items: NavItem[], pathname: string): string | undefined {
  let best: { href: string; len: number } | undefined;
  for (const item of items) {
    for (const p of item.match ?? [item.href]) {
      if ((pathname === p || pathname.startsWith(`${p}/`)) && (!best || p.length > best.len)) {
        best = { href: item.href, len: p.length };
      }
    }
  }
  return best?.href;
}

export function NavPills({ items, className = "" }: { items: NavItem[]; className?: string }) {
  const pathname = usePathname();
  const current = activeHref(items, pathname);
  return (
    <nav className={`items-center gap-2 ${className}`}>
      {items.map((item) => {
        const active = item.href === current;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`shrink-0 rounded-full border px-3.5 py-1.5 text-sm transition-colors ${
              active ? "border-line bg-line text-ink" : "border-line-strong text-ink-2 hover:bg-card"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
