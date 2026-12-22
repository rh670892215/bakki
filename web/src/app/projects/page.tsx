import { navIndex } from "@/components/nav";
import { PageHead, SectionHead } from "@/components/section-label";
import { pageMeta } from "@/config/meta";
import { ProjectCard } from "@/features/projects/project-card";
import { projects } from "@/features/projects/projects";

export const metadata = pageMeta({
  title: "项目",
  description: "亲手实现一遍常用的基础设施：Web 框架、RPC 框架、ORM、分布式缓存等，每个项目都配有实现笔记。",
  path: "/projects",
});

export default function ProjectsPage() {
  const featured = projects.filter((p) => p.featured);
  const others = projects.filter((p) => !p.featured);
  return (
    <div>
      <PageHead
        index={navIndex("/projects")}
        en="Work"
        title="项目"
        lead="亲手实现一遍常用的基础设施，是理解它们最直接的方式。每个项目都配有一篇实现笔记，讲清楚设计取舍与关键代码。"
      />

      <section className="band border-t border-line py-10">
        <SectionHead index="01" title="用 Go 从零实现" />
        <p className="mt-4 text-sm leading-7 text-muted">
          参考 geektutu 的《7 天用 Go 从零实现》系列，按自己的理解复现（均带单元测试），并把设计取舍整理成实现笔记。
        </p>
        <div className="mt-5 grid gap-3">
          {featured.map((project) => (
            <ProjectCard key={project.slug} project={project} />
          ))}
        </div>
      </section>

      <section className="band border-t border-line py-10">
        <SectionHead index="02" title="更多实践" />
        <div className="mt-5 grid gap-3">
          {others.map((project) => (
            <ProjectCard key={project.slug} project={project} />
          ))}
        </div>
      </section>
    </div>
  );
}
