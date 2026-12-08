import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col justify-center px-6 py-24 md:px-10">
      <p className="font-mono text-sm uppercase tracking-wider text-subtle">404</p>
      <h1 className="mt-4 max-w-3xl text-[2rem] leading-[1.3] tracking-tight md:text-[3rem]">
        <span className="font-semibold">这一页被水冲走了。</span>
        <span className="font-serif text-ink-2">要找的内容可能已经搬家，或者从未存在过。</span>
      </h1>
      <div className="mt-10 flex gap-3 text-sm">
        <Link href="/" className="rounded-lg bg-ink px-4 py-2.5 text-paper hover:bg-ink-2">
          回到首页
        </Link>
        <Link href="/blog" className="rounded-lg bg-card px-4 py-2.5 hover:bg-line">
          浏览博客
        </Link>
      </div>
    </div>
  );
}
