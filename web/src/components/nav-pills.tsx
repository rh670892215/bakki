"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { site } from "@/config/site";

export function NavPills({ className = "" }: { className?: string }) {
  const pathname = usePathname();
  return (
    <nav className={`items-center gap-2 ${className}`}>
      {site.nav.map((item) => {
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`rounded-full border px-3.5 py-1.5 text-sm transition-colors ${
              active
                ? "border-line bg-line text-ink"
                : "border-line-strong text-ink-2 hover:bg-card"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
