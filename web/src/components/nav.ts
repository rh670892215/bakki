// 导航项（服务端计算）：按内容开关过滤后传给客户端组件。只能在服务端组件中调用。
import { site, type NavItem } from "@/config/site";
import { interviewPublished } from "@/features/interview/interview";

export function navItems(): NavItem[] {
  return site.nav.filter((item) => item.href !== "/interview" || interviewPublished());
}
