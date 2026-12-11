import Link from "next/link";
import { navItems } from "@/components/nav";
import { NavPills } from "@/components/nav-pills";
import { site } from "@/config/site";

// 宽屏：导航 | 字标 | GitHub 三栏；窄屏：字标 + GitHub 一行，导航单独一行可横向滑动
export function SiteHeader() {
  const items = navItems();
  return (
    <header className="mx-auto w-full max-w-[1280px] px-6 py-5 md:px-10">
      <div className="grid grid-cols-[1fr_auto] items-center gap-4 xl:grid-cols-[1fr_auto_1fr]">
        <NavPills items={items} className="hidden xl:flex" />
        <Link href="/" className="flex items-baseline gap-2 justify-self-start xl:justify-self-center" aria-label="首页">
          <span className="text-[1.35rem] font-bold uppercase tracking-[0.18em]">{site.name}</span>
          <span className="font-serif text-lg text-muted">岸</span>
        </Link>
        <a
          href={site.github}
          className="justify-self-end rounded-full border border-line-strong px-3.5 py-1.5 text-sm text-ink-2 transition-colors hover:bg-card"
        >
          GitHub ↗
        </a>
      </div>
      <NavPills items={items} className="-mx-6 mt-4 flex overflow-x-auto px-6 pb-1 [scrollbar-width:none] md:-mx-10 md:px-10 xl:hidden" />
    </header>
  );
}
