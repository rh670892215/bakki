import Link from "next/link";
import { ArrowRight } from "@/components/icons";

// 页面眉题：编号小标 + 标题 + 一句导语。所有一级页面共用。
export function PageHead({
  index,
  en,
  title,
  lead,
  children,
}: {
  index?: string;
  en: string;
  title: string;
  lead?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <header className="band rise pb-10 pt-10 sm:pb-12 sm:pt-14">
      <p className="meta flex items-center gap-2 uppercase tracking-wider">
        {index && <span className="rounded border border-line px-1.5 py-0.5 tracking-normal">{index}</span>}
        <span>{en}</span>
      </p>
      <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-[2.5rem] sm:leading-[1.15]">{title}</h1>
      {lead && <p className="mt-4 max-w-xl leading-7 text-muted">{lead}</p>}
      {children}
    </header>
  );
}

// 分区标题：编号小标 + 标题，右侧可选链接
export function SectionHead({ index, title, href, linkText }: { index?: string; title: string; href?: string; linkText?: string }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <h2 className="flex items-center gap-2.5 text-sm font-medium text-fg-2">
        {index && <span className="meta rounded border border-line px-1.5 py-0.5 text-[0.6875rem]">{index}</span>}
        {title}
      </h2>
      {href && (
        <Link href={href} className="group inline-flex items-center gap-1 text-sm text-subtle transition-colors hover:text-fg">
          {linkText ?? "查看全部"}
          <ArrowRight className="transition-transform duration-300 ease-swift group-hover:translate-x-0.5" />
        </Link>
      )}
    </div>
  );
}
