import type { Metadata } from "next";
import { SectionLabel } from "@/components/section-label";
import { ProjectCard } from "@/features/projects/project-card";
import { projects } from "@/features/projects/projects";

export const metadata: Metadata = { title: "项目" };

export default function ProjectsPage() {
  const featured = projects.filter((p) => p.featured);
  const others = projects.filter((p) => !p.featured);
  return (
    <div className="mx-auto w-full max-w-[1280px] px-6 pt-10 md:px-10 md:pt-16">
      <header className="mb-14 grid gap-6 md:grid-cols-[1fr_1.2fr] md:items-end">
        <div>
          <h1 className="text-5xl font-semibold tracking-tight md:text-7xl">项目</h1>
          <p className="mt-4 font-mono text-sm uppercase tracking-wider text-subtle">{projects.length} 个项目</p>
        </div>
        <p className="font-serif text-xl leading-relaxed text-ink-2 md:text-2xl">
          亲手实现一遍常用的基础设施，是理解它们最直接的方式。每个项目都配有一篇实现笔记，讲清楚设计取舍与关键代码。
        </p>
      </header>

      <SectionLabel title="用 Go 从零实现" />
      <p className="-mt-3 mb-8 max-w-3xl text-sm leading-6 text-muted">
        参考 geektutu 的《7 天用 Go 从零实现》系列，按自己的理解复现（均带单元测试），并把设计取舍整理成实现笔记。
      </p>
      <div className="grid gap-4 md:grid-cols-2">
        {featured.map((project) => (
          <ProjectCard key={project.slug} project={project} />
        ))}
      </div>

      <div className="mt-20">
        <SectionLabel title="更多实践" />
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {others.map((project) => (
            <ProjectCard key={project.slug} project={project} />
          ))}
        </div>
      </div>
    </div>
  );
}
