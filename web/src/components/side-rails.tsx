import { RailStatus } from "@/components/api-status";
import { CodeIcon, GitHubIcon, RssIcon } from "@/components/icons";
import { site } from "@/config/site";

const REPO = `${site.github}/bakki`;
const at = (ms: number) => ({ "--t": `${ms}ms` }) as React.CSSProperties;

// 固定在屏幕两侧的竖栏（宽屏才显示），形式借鉴自 v4.brittanychiang.com：
// 左边是一列图标链接，右边是一行竖排的等宽小字，下面各接一条竖线。
// 右边那行字是本站此刻的真实运行状态（浏览器 → Caddy → Go API → PostgreSQL 的探针结果）。
export function SideRails() {
  return (
    <>
      <div className="rail rail-left fade-in" style={at(900)}>
        <a href={site.github} aria-label="GitHub 主页" title="GitHub">
          <GitHubIcon className="!h-5 !w-5" />
        </a>
        <a href={REPO} aria-label="本站源码" title="本站源码">
          <CodeIcon className="!h-5 !w-5" />
        </a>
        <a href="/feed.xml" aria-label="RSS 订阅" title="RSS 订阅">
          <RssIcon className="!h-5 !w-5" />
        </a>
      </div>
      <div className="rail rail-right fade-in" style={at(900)}>
        <RailStatus />
      </div>
    </>
  );
}
