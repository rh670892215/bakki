import { navItems } from "@/components/nav";
import { HeaderShell } from "@/components/site-nav";
import { site } from "@/config/site";

// 页眉：导航项在服务端按内容开关过滤（navItems 要读内容文件），交互部分在 HeaderShell 里。
export function SiteHeader() {
  return <HeaderShell items={navItems()} avatar={site.avatar} author={site.author} />;
}
