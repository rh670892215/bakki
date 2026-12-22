// 导航项（服务端计算）：按内容开关过滤后传给客户端组件。只能在服务端组件中调用。
import { site, type NavItem } from "@/config/site";
import { interviewPublished } from "@/features/interview/interview";

export function navItems(): NavItem[] {
  return site.nav.filter((item) => item.href !== "/interview" || interviewPublished());
}

// 页面在导航中的序号（"01"、"02"…），用于页面眉题与首页目录；隐藏面试页时后面的序号自动前移。
export function navIndex(href: string): string {
  const i = navItems().findIndex((item) => item.href === href);
  return String(i + 1).padStart(2, "0");
}
