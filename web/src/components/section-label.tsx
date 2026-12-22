import Link from "next/link";
import { ArrowRight } from "@/components/icons";

// 页面眉题：序号 + 英文小标注、衬线大标题、右侧衬线导语。所有一级页面共用，保证版式一致。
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
    <header className="pt-10 md:pt-20">
      <p className="eyebrow flex gap-3">
        {index && <span className="text-seal">{index}</span>}
        <span>{en}</span>
      </p>
      <div className="mt-5 grid gap-x-10 gap-y-7 lg:grid-cols-12 lg:items-end">
        <h1 className="display text-[clamp(3.25rem,10vw,7.25rem)] lg:col-span-6">{title}</h1>
        {lead && (
          <p className="max-w-xl font-serif text-xl leading-[1.65] text-ink-2 lg:col-span-5 lg:col-start-8 lg:pb-2 lg:text-[1.375rem]">
            {lead}
          </p>
        )}
      </div>
      {children}
    </header>
  );
}

// 分区标题：顶部一条墨色实线，左侧标题与英文小标注，右侧可选链接
export function SectionHead({ title, en, href, linkText }: { title: string; en?: string; href?: string; linkText?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-6 border-t border-ink pt-4">
      <h2 className="flex items-baseline gap-3">
        <span className="font-semibold">{title}</span>
        {en && <span className="eyebrow">{en}</span>}
      </h2>
      {href && (
        <Link href={href} className="group inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-ink">
          {linkText ?? "查看全部"}
          <ArrowRight className="transition-transform duration-300 ease-swift group-hover:translate-x-1" />
        </Link>
      )}
    </div>
  );
}
