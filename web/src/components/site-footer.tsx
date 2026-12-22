import Link from "next/link";
import { ApiStatus } from "@/components/api-status";
import { ArrowUpRight } from "@/components/icons";
import { navItems } from "@/components/nav";
import { site } from "@/config/site";

const REPO = `${site.github}/bakki`;

export function SiteFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="band border-t border-line py-10 text-sm text-muted">
      <nav aria-label="页脚导航" className="flex flex-wrap gap-x-5 gap-y-2">
        <Link href="/" className="transition-colors hover:text-fg">
          首页
        </Link>
        {navItems().map((item) => (
          <Link key={item.href} href={item.href} className="transition-colors hover:text-fg">
            {item.label}
          </Link>
        ))}
        <a href="/feed.xml" className="transition-colors hover:text-fg">
          RSS
        </a>
        <a href={site.github} className="inline-flex items-center gap-1 transition-colors hover:text-fg">
          GitHub
          <ArrowUpRight />
        </a>
        <a href={REPO} className="inline-flex items-center gap-1 transition-colors hover:text-fg">
          本站源码
          <ArrowUpRight />
        </a>
      </nav>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 text-[0.8125rem] text-subtle">
        <p className="flex flex-wrap gap-x-4 gap-y-1">
          <span>
            © {year} {site.author}
          </span>
          {site.icp && (
            <a href="https://beian.miit.gov.cn/" rel="noreferrer" className="transition-colors hover:text-fg">
              {site.icp}
            </a>
          )}
          {site.police && (
            <a href="https://beian.mps.gov.cn/" rel="noreferrer" className="transition-colors hover:text-fg">
              {site.police}
            </a>
          )}
        </p>
        <ApiStatus />
      </div>
    </footer>
  );
}
