import Link from "next/link";
import { DecoderText } from "@/components/decoder-text";

// 页面眉题：等宽强调色小标 + 大标题（逐字解码出现）+ 一句导语。所有一级页面共用。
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
  const step = (i: number) => ({ "--i": i, "--t": "150ms" }) as React.CSSProperties;
  return (
    <header className="page-top pb-4">
      <p className="eyebrow fade-up" style={step(0)}>
        {index && `${index}. `}
        {en}
      </p>
      <h1 className="big-heading fade-up mt-4" style={step(1)}>
        <DecoderText text={title} delay={300} />
      </h1>
      {lead && (
        <p className="fade-up mt-6 max-w-2xl text-lg leading-8 text-muted" style={step(2)}>
          {lead}
        </p>
      )}
      {children && (
        <div className="fade-up" style={step(3)}>
          {children}
        </div>
      )}
    </header>
  );
}

// 分区标题："01. 标题 ————"，右侧可选一个等宽小链接
export function SectionHead({ index, title, href, linkText }: { index?: string; title: string; href?: string; linkText?: string }) {
  return (
    <div className="mb-10 flex items-center justify-between gap-6" data-reveal>
      <h2 className="num-heading !mb-0 min-w-0 flex-1" data-n={index}>
        {title}
      </h2>
      {href && (
        <Link href={href} className="link shrink-0 font-mono text-[0.8125rem]">
          {linkText ?? "查看全部"}
        </Link>
      )}
    </div>
  );
}
