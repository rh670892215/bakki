import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "@/components/icons";
import type { Project } from "./projects";

// 项目卡片：名称与类型、一句话说明、技术标签、规模，以及笔记 / 源码 / 参考教程的入口
export function ProjectCard({ project }: { project: Project }) {
  return (
    <article id={project.slug} className="card scroll-mt-24 p-5 hover:border-line-strong sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 className="text-lg font-semibold tracking-tight">{project.name}</h3>
        <p className="text-xs text-subtle">
          {project.kind} · {project.year}
        </p>
      </div>
      <p className="mt-2.5 text-[0.9375rem] leading-7 text-muted">{project.summary}</p>

      <ul className="mt-4 flex flex-wrap gap-1.5">
        {project.stack.split(" · ").map((tech) => (
          <li key={tech} className="rounded-full border border-line bg-surface-2 px-2.5 py-0.5 text-xs text-fg-2">
            {tech}
          </li>
        ))}
        <li className="px-1 py-0.5 text-xs text-subtle">{project.size}</li>
      </ul>

      <p className="mt-5 flex flex-wrap gap-x-5 gap-y-2 border-t border-line pt-4 text-sm">
        {project.post && (
          <Link href={`/blog/${project.post}`} className="group inline-flex items-center gap-1 font-medium text-accent-text">
            实现笔记
            <ArrowRight className="transition-transform duration-300 ease-swift group-hover:translate-x-0.5" />
          </Link>
        )}
        <a href={project.repo} className="inline-flex items-center gap-1 text-muted transition-colors hover:text-fg">
          源码
          <ArrowUpRight />
        </a>
        {project.reference && (
          <a href={project.reference.url} className="inline-flex items-center gap-1 text-muted transition-colors hover:text-fg">
            参考：{project.reference.label}
            <ArrowUpRight />
          </a>
        )}
      </p>
    </article>
  );
}
