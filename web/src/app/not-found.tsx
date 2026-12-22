import Link from "next/link";
import { ArrowRight } from "@/components/icons";

export default function NotFound() {
  return (
    <div className="shell flex flex-1 flex-col justify-center py-24">
      <p className="eyebrow flex gap-3">
        <span className="text-seal">404</span>
        <span>Not found</span>
      </p>
      <h1 className="display mt-6 max-w-4xl text-[clamp(2.5rem,7vw,5.5rem)] leading-[1.2]">这一页被水冲走了。</h1>
      <p className="mt-6 max-w-xl font-serif text-xl leading-[1.7] text-ink-2">要找的内容可能已经搬家，或者从未存在过。</p>
      <div className="mt-12 flex flex-wrap gap-x-10 gap-y-3 border-t border-ink pt-5">
        {[
          ["/", "回到首页"],
          ["/blog", "浏览博客"],
        ].map(([href, label]) => (
          <Link key={href} href={href} className="group inline-flex items-center gap-2 font-medium">
            <span className="decoration-seal decoration-1 underline-offset-[0.3em] group-hover:underline">{label}</span>
            <ArrowRight className="text-seal transition-transform duration-300 ease-swift group-hover:translate-x-1" />
          </Link>
        ))}
      </div>
    </div>
  );
}
