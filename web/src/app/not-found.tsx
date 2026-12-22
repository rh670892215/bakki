import Link from "next/link";
import { ArrowRight } from "@/components/icons";

export default function NotFound() {
  return (
    <div className="band flex flex-1 flex-col justify-center py-24">
      <p className="meta">404</p>
      <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">这一页不存在。</h1>
      <p className="mt-4 max-w-md leading-7 text-muted">要找的内容可能已经搬家，或者从未存在过。</p>
      <div className="mt-8 flex flex-wrap gap-2 text-sm">
        <Link href="/" className="group inline-flex items-center gap-1.5 rounded-full bg-fg px-4 py-2 font-medium text-base transition-opacity hover:opacity-90">
          回到首页
          <ArrowRight className="transition-transform duration-300 ease-swift group-hover:translate-x-0.5" />
        </Link>
        <Link href="/blog" className="rounded-full border border-line px-4 py-2 text-muted transition-colors hover:border-line-strong hover:text-fg">
          浏览博客
        </Link>
      </div>
    </div>
  );
}
