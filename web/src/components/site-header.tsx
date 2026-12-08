import Link from "next/link";
import { NavPills } from "@/components/nav-pills";
import { site } from "@/config/site";

export function SiteHeader() {
  return (
    <header className="mx-auto grid w-full max-w-[1280px] grid-cols-[1fr_auto] items-center gap-4 px-6 py-5 md:grid-cols-[1fr_auto_1fr] md:px-10">
      <NavPills className="hidden md:flex" />
      <Link href="/" className="flex items-baseline gap-2 justify-self-start md:justify-self-center" aria-label="首页">
        <span className="text-[1.35rem] font-bold uppercase tracking-[0.18em]">{site.name}</span>
        <span className="font-serif text-lg text-muted">岸</span>
      </Link>
      <div className="flex items-center justify-end gap-2">
        <NavPills className="flex md:hidden" />
        <a
          href={site.github}
          className="hidden rounded-full border border-line-strong px-3.5 py-1.5 text-sm text-ink-2 transition-colors hover:bg-card md:inline-block"
        >
          GitHub ↗
        </a>
      </div>
    </header>
  );
}
