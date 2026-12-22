import Link from "next/link";
import { CommandPalette } from "@/components/command-palette";
import { ArrowUpRight } from "@/components/icons";
import { navItems } from "@/components/nav";
import { Seal } from "@/components/seal";
import { SiteNav } from "@/components/site-nav";
import { site } from "@/config/site";

// 宽屏：印章字标 | 导航 | 搜索与 GitHub 一行；窄屏：导航单独一行，放不下时可横向滑动
export function SiteHeader() {
  const items = navItems();
  return (
    <header className="shell">
      <div className="flex items-center justify-between gap-6 py-5 md:py-7">
        <Link href="/" className="group flex items-center gap-3" aria-label="bakki 首页">
          <Seal className="h-7 w-7 transition-transform duration-500 ease-swift group-hover:-rotate-6" />
          <span className="font-serif text-[1.65rem] leading-none tracking-tight">{site.name}</span>
        </Link>
        <SiteNav items={items} className="hidden items-center gap-9 text-[0.95rem] md:flex" />
        <div className="flex items-center gap-1 text-sm text-muted">
          <CommandPalette />
          <a href={site.github} className="inline-flex items-center gap-1 px-2 py-1.5 transition-colors hover:text-ink">
            GitHub
            <ArrowUpRight />
          </a>
        </div>
      </div>
      <SiteNav
        items={items}
        className="-mx-5 flex gap-7 overflow-x-auto px-5 pb-3 text-[0.95rem] [scrollbar-width:none] md:hidden [&::-webkit-scrollbar]:hidden"
      />
    </header>
  );
}
