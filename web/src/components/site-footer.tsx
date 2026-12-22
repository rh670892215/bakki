import { ApiStatus } from "@/components/api-status";
import { CodeIcon, GitHubIcon, RssIcon } from "@/components/icons";
import { site } from "@/config/site";

const REPO = `${site.github}/bakki`;

// 页脚：居中的等宽小字。窄屏上没有两侧竖栏，图标链接改放在这里。
export function SiteFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="px-6 pb-8 pt-16 text-center font-mono text-xs leading-6 text-subtle">
      <div className="mb-4 flex justify-center gap-2 text-fg-2 md:hidden">
        <a href={site.github} aria-label="GitHub 主页" className="icon-btn">
          <GitHubIcon className="!h-5 !w-5" />
        </a>
        <a href={REPO} aria-label="本站源码" className="icon-btn">
          <CodeIcon className="!h-5 !w-5" />
        </a>
        <a href="/feed.xml" aria-label="RSS 订阅" className="icon-btn">
          <RssIcon className="!h-5 !w-5" />
        </a>
      </div>
      <p>
        由 {site.author} 搭建 · 形式借鉴{" "}
        <a href="https://v4.brittanychiang.com/" className="transition-colors hover:text-accent-text">
          Brittany Chiang
        </a>{" "}
        与{" "}
        <a href="https://hamishw.com/" className="transition-colors hover:text-accent-text">
          Hamish Williams
        </a>
      </p>
      <p className="flex flex-wrap items-center justify-center gap-x-4">
        <span>
          © {year} {site.author}
        </span>
        {site.icp && (
          <a href="https://beian.miit.gov.cn/" rel="noreferrer" className="transition-colors hover:text-accent-text">
            {site.icp}
          </a>
        )}
        {site.police && (
          <a href="https://beian.mps.gov.cn/" rel="noreferrer" className="transition-colors hover:text-accent-text">
            {site.police}
          </a>
        )}
        <ApiStatus className="md:hidden" />
      </p>
    </footer>
  );
}
