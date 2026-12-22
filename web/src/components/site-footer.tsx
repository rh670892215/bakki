import Link from "next/link";
import { ApiStatus } from "@/components/api-status";
import { ArrowUpRight } from "@/components/icons";
import { navItems } from "@/components/nav";
import { Seal } from "@/components/seal";
import { site } from "@/config/site";

const REPO = `${site.github}/bakki`;

export function SiteFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="mt-28 bg-night text-on-night md:mt-40">
      <div className="shell grid gap-x-10 gap-y-14 py-16 md:grid-cols-12 md:py-24">
        <div className="md:col-span-6">
          <Link href="/" className="inline-flex items-end gap-4" aria-label="bakki 首页">
            <span className="display text-[5.5rem] leading-[0.8] tracking-[-0.045em] md:text-[7.5rem]">{site.name}</span>
            <Seal className="mb-1 h-10 w-10 md:h-14 md:w-14" />
          </Link>
          <p className="mt-9 max-w-sm font-serif text-xl leading-relaxed text-on-night-muted">坐在岸边，记下流过的一切。</p>
        </div>

        <nav aria-label="页脚导航" className="md:col-span-3">
          <p className="eyebrow text-on-night-muted">站点</p>
          <ul className="mt-5 space-y-2.5">
            <li>
              <Link href="/" className="transition-colors hover:text-seal">
                首页
              </Link>
            </li>
            {navItems().map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="transition-colors hover:text-seal">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="md:col-span-3">
          <p className="eyebrow text-on-night-muted">其他</p>
          <ul className="mt-5 space-y-2.5">
            {[
              ["GitHub", site.github],
              ["本站源码", REPO],
            ].map(([label, href]) => (
              <li key={href}>
                <a href={href} className="inline-flex items-center gap-1.5 transition-colors hover:text-seal">
                  {label}
                  <ArrowUpRight className="text-on-night-muted" />
                </a>
              </li>
            ))}
            <li>
              <a href="/feed.xml" className="transition-colors hover:text-seal">
                RSS 订阅
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="shell">
        <div className="flex flex-col gap-x-8 gap-y-3 border-t border-night-line py-6 text-xs text-on-night-muted sm:flex-row sm:items-center sm:justify-between">
          <p className="flex flex-wrap gap-x-5 gap-y-1">
            <span>
              © {year} {site.author}
            </span>
            {site.icp && (
              <a href="https://beian.miit.gov.cn/" rel="noreferrer" className="transition-colors hover:text-on-night">
                {site.icp}
              </a>
            )}
            {site.police && (
              <a href="https://beian.mps.gov.cn/" rel="noreferrer" className="transition-colors hover:text-on-night">
                {site.police}
              </a>
            )}
          </p>
          <ApiStatus />
        </div>
      </div>
    </footer>
  );
}
