import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "@/components/icons";
import type { Project } from "./projects";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[3.5rem_1fr] gap-x-6 border-b border-line py-3">
      <dt className="text-[0.8125rem] leading-6 text-subtle">{label}</dt>
      <dd className="min-w-0 break-words text-[0.9375rem] leading-6 text-ink-2">{children}</dd>
    </div>
  );
}

// 项目条目：左侧编号与衬线大名，右侧一句话说明、规格表与实现笔记入口
export function ProjectCard({ project, index }: { project: Project; index: number }) {
  return (
    <article id={project.slug} className="grid scroll-mt-8 gap-x-10 gap-y-6 border-t border-ink pb-14 pt-5 md:pb-20 lg:grid-cols-12">
      <div className="lg:col-span-5">
        <p className="eyebrow flex gap-3">
          <span className="text-seal">{String(index + 1).padStart(2, "0")}</span>
          <span>
            {project.kind} · {project.year}
          </span>
        </p>
        <h2 className="display mt-4 break-words text-[2.75rem] leading-[1.1] md:text-6xl">{project.name}</h2>
      </div>

      <div className="lg:col-span-6 lg:col-start-7">
        <p className="font-serif text-xl leading-[1.7] text-ink-2">{project.summary}</p>
        <dl className="mt-6 border-t border-line">
          <Row label="技术">{project.stack}</Row>
          <Row label="规模">{project.size}</Row>
          {project.reference && (
            <Row label="参考">
              <a href={project.reference.url} className="u-link inline-flex items-center gap-1.5">
                {project.reference.label}
                <ArrowUpRight />
              </a>
            </Row>
          )}
          <Row label="源码">
            <a href={project.repo} className="u-link break-all">
              {project.repo.replace("https://", "")} <ArrowUpRight />
            </a>
          </Row>
        </dl>
        {project.post && (
          <Link href={`/blog/${project.post}`} className="group mt-6 inline-flex items-center gap-2 font-medium">
            <span className="decoration-seal decoration-1 underline-offset-[0.3em] group-hover:underline">阅读实现笔记</span>
            <ArrowRight className="text-seal transition-transform duration-300 ease-swift group-hover:translate-x-1" />
          </Link>
        )}
      </div>
    </article>
  );
}
