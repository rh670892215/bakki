import Link from "next/link";
import { ApiStatus } from "@/components/api-status";
import { navItems } from "@/components/nav";
import { site } from "@/config/site";

export function SiteFooter() {
  return (
    <footer className="mt-24 bg-night text-on-night">
      <div className="mx-auto grid w-full max-w-[1280px] gap-12 px-6 py-16 md:grid-cols-[1fr_2fr] md:px-10">
        <div className="space-y-4">
          <p className="flex items-baseline gap-2">
            <span className="text-3xl font-bold uppercase tracking-[0.18em]">{site.name}</span>
            <span className="font-serif text-2xl text-on-night-muted">岸</span>
          </p>
          <p className="max-w-xs font-serif text-lg leading-relaxed text-on-night-muted">坐在岸边，记下流过的一切。</p>
        </div>
        <div className="grid gap-x-8 gap-y-4 text-sm sm:grid-cols-2">
          <div className="border-t border-white/15 pt-4">
            <p className="mb-3 text-on-night-muted">站点</p>
            <ul className="space-y-2">
              <li>
                <Link href="/" className="hover:text-clay">首页</Link>
              </li>
              {navItems().map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="hover:text-clay">{item.label}</Link>
                </li>
              ))}
            </ul>
          </div>
          <div className="border-t border-white/15 pt-4">
            <p className="mb-3 text-on-night-muted">链接</p>
            <ul className="space-y-2">
              <li>
                <a href={site.github} className="hover:text-clay">GitHub ↗</a>
              </li>
            </ul>
          </div>
        </div>
      </div>
      <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-3 border-t border-white/10 px-6 py-6 text-xs text-on-night-muted sm:flex-row sm:items-center sm:justify-between md:px-10">
        <p>© {new Date().getFullYear()} {site.author}</p>
        <ApiStatus />
      </div>
    </footer>
  );
}
