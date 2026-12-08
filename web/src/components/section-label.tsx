import Link from "next/link";

// 分区标题：上下细线夹一个粗体小标签，右侧可选链接
export function SectionLabel({ title, href, linkText }: { title: string; href?: string; linkText?: string }) {
  return (
    <div className="mb-8 flex items-center justify-between border-y border-line-strong py-3.5">
      <h2 className="text-sm font-semibold">{title}</h2>
      {href && (
        <Link href={href} className="text-sm text-muted transition-colors hover:text-ink">
          {linkText ?? "查看全部"} →
        </Link>
      )}
    </div>
  );
}

// 元信息行：小胶囊标签 + 灰色说明文字
export function Meta({ tag, children }: { tag?: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.8rem] text-subtle">
      {tag && <span className="rounded-full bg-line px-2.5 py-0.5 text-ink-2">{tag}</span>}
      {children}
    </div>
  );
}
