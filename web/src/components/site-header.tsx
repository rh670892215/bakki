import Image from "next/image";
import Link from "next/link";
import { CommandPalette } from "@/components/command-palette";
import { navItems } from "@/components/nav";
import { SiteNav } from "@/components/site-nav";
import { ThemeToggle } from "@/components/theme-toggle";
import { site } from "@/config/site";

// 页眉：一枚悬浮在顶部的胶囊——头像（回首页）、导航、搜索、主题切换。固定定位，不占版面高度。
export function SiteHeader() {
  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-40 flex justify-center px-3 pt-3 sm:pt-4">
      <div className="pointer-events-auto flex max-w-full items-center gap-0.5 rounded-full border border-line bg-surface/80 p-1 shadow-[0_1px_2px_rgb(0_0_0/0.04),0_10px_30px_-14px_rgb(0_0_0/0.25)] backdrop-blur-md sm:gap-1 sm:p-1.5">
        <Link href="/" aria-label={`${site.author} 的首页`} className="shrink-0 rounded-full transition-transform duration-300 ease-swift hover:scale-105">
          <Image src={site.avatar} alt="" width={64} height={64} className="h-7 w-7 rounded-full sm:h-8 sm:w-8" priority />
        </Link>
        <SiteNav items={navItems()} />
        <span className="mx-0.5 hidden h-4 w-px shrink-0 bg-line sm:block" aria-hidden />
        <CommandPalette />
        <ThemeToggle />
      </div>
    </header>
  );
}
