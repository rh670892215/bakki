import Link from "next/link";

// 404：一个很大的等宽数字、一句话、一个回首页的按钮
export default function NotFound() {
  return (
    <div className="shell flex flex-1 flex-col items-center justify-center py-32 text-center">
      <p className="fade-up font-mono text-[clamp(6.25rem,25vw,12.5rem)] leading-none text-accent-text">404</p>
      <h1 className="fade-up mt-2 text-[clamp(1.875rem,5vw,3.125rem)] font-semibold tracking-tight" style={{ "--i": 1 } as React.CSSProperties}>
        这一页不存在
      </h1>
      <p className="fade-up mt-5 max-w-md leading-7 text-muted" style={{ "--i": 2 } as React.CSSProperties}>
        要找的内容可能已经搬家，或者从未存在过。
      </p>
      <div className="fade-up mt-12 flex flex-wrap justify-center gap-5" style={{ "--i": 3 } as React.CSSProperties}>
        <Link href="/" className="btn">
          回到首页
        </Link>
        <Link href="/blog" className="btn">
          浏览博客
        </Link>
      </div>
    </div>
  );
}
