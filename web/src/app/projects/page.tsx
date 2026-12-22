import { navIndex } from "@/components/nav";
import { PageHead } from "@/components/section-label";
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
    <div className="shell">
      <PageHead
        index={navIndex("/projects")}
        en="Work"
        title="项目"
        lead="亲手实现一遍常用的基础设施，是理解它们最直接的方式。每个项目都配有一篇实现笔记，讲清楚设计取舍与关键代码。"
      />

      <div className="mt-14 grid gap-x-10 gap-y-3 pb-10 md:mt-20 lg:grid-cols-12">
        <p className="eyebrow lg:col-span-5">用 Go 从零实现 · {featured.length} 个</p>
        <p className="text-sm leading-7 text-muted lg:col-span-6 lg:col-start-7">
          参考 geektutu 的《7 天用 Go 从零实现》系列，按自己的理解复现（均带单元测试），并把设计取舍整理成实现笔记。
        </p>
      </div>
      {featured.map((project, i) => (
        <ProjectCard key={project.slug} project={project} index={i} />
      ))}

      <p className="eyebrow pb-10 pt-6">更多实践 · {others.length} 个</p>
      {others.map((project, i) => (
        <ProjectCard key={project.slug} project={project} index={featured.length + i} />
      ))}
    </div>
  );
}
