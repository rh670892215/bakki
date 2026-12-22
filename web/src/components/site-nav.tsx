"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { NavItem } from "@/config/site";

// 主导航：纯文字，当前页下方有一条朱色细线
export function SiteNav({ items, className = "" }: { items: NavItem[]; className?: string }) {
  const pathname = usePathname();
  return (
    <nav aria-label="主导航" className={className}>
      {items.map((item) => {
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`group relative shrink-0 py-1.5 transition-colors duration-200 ${active ? "text-ink" : "text-muted hover:text-ink"}`}
          >
            {item.label}
            <span
              className={`absolute inset-x-0 bottom-0 h-px origin-left bg-seal transition-transform duration-300 ease-swift ${
                active ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
              }`}
            />
          </Link>
        );
      })}
    </nav>
  );
}
