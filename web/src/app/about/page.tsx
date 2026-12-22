import Image from "next/image";
import Link from "next/link";
import { ApiStatusList } from "@/components/api-status";
import { navIndex } from "@/components/nav";
import { PageHead, SectionHead } from "@/components/section-label";
import { pageMeta } from "@/config/meta";
import { site } from "@/config/site";
import { STACK } from "@/config/stack";
import { getAboutHtml } from "@/features/about/about";
import { getAllPosts } from "@/features/blog/posts";
import { projects } from "@/features/projects/projects";

export const metadata = pageMeta({ title: "关于", path: "/about" });

const REPO = `${site.github}/bakki`;

// 关于页：除了可选的个人介绍（content/about.md，由站主本人撰写），其余内容都从文章与项目数据自动统计。
export default async function AboutPage() {
  const posts = getAllPosts();
  const aboutHtml = await getAboutHtml();

  const tagCount = new Map<string, number>();
  for (const post of posts) for (const tag of post.tags) tagCount.set(tag, (tagCount.get(tag) ?? 0) + 1);
  const topics = [...tagCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10);
  const max = topics[0]?.[1] ?? 1;
  const since = posts.at(-1)?.date.slice(0, 4);

  const figures: [string, string][] = [
    [String(posts.length), "篇技术文章"],
    [String(projects.length), "个开源项目"],
    [since ?? "—", "年开始写作"],
    ["1", "台自建服务器"],
  ];

  return (
    <div className="shell">
      <div className="wrap">
        <PageHead index={navIndex("/about")} en="About" title="关于" lead={site.description} />

        {aboutHtml && (
          <section className="sect">
            <SectionHead title="关于我" />
            <div className="prose max-w-3xl" data-reveal dangerouslySetInnerHTML={{ __html: aboutHtml }} />
          </section>
        )}

        <dl className="grid grid-cols-2 gap-x-8 gap-y-10 pb-4 pt-16 md:grid-cols-4" data-reveal>
          {figures.map(([value, label]) => (
            <div key={label} className="border-l-2 border-line-strong pl-5">
              <dt className="font-mono text-4xl font-light tabular-nums text-accent-text sm:text-5xl">{value}</dt>
              <dd className="mt-3 text-sm text-muted">{label}</dd>
            </div>
          ))}
        </dl>

        <section className="sect">
          <SectionHead index="01" title="关于本站" />
          <div className="grid items-start gap-x-14 gap-y-14 md:grid-cols-[3fr_2fr]">
            <div className="text-[1.0625rem] leading-8 text-fg-2" data-reveal>
              <p>
                这个网站本身也是一个作品：前端、后端、数据库、网关与发布流水线全部自建，运行在一台云服务器上。想知道每一层是怎么理解的，
                <Link href="/blog" className="link">
                  博客
                </Link>
                里有对应的笔记；源码与完整的维护文档都在{" "}
                <a href={REPO} className="link">
                  GitHub
                </a>
                。
              </p>
              <p className="mt-4">
                页面的形式与交互借鉴自两个开源的个人站：
                <a href="https://v4.brittanychiang.com/" className="link">
                  Brittany Chiang 的 v4
                </a>
                （编号导航、两侧竖栏、标签面板、交错的项目展示）与{" "}
                <a href="https://hamishw.com/" className="link">
                  Hamish Williams 的个人站
                </a>
                （首屏的起伏球体、解码文字、轮换词）。字体是 Geist 与 Geist Mono（开源，自托管），中文使用系统字体。
              </p>
            </div>
            <div className="mx-auto w-[70%] max-w-[18.75rem] md:mx-0 md:w-full" data-reveal style={{ "--d": "300ms" } as React.CSSProperties}>
              <a href={site.github} className="portrait" aria-label={`${site.author} 的 GitHub 主页`}>
                <Image src={site.avatar} alt={`${site.author} 的头像`} width={600} height={600} />
              </a>
            </div>
          </div>
        </section>

        <section id="status" className="sect scroll-mt-10">
          <SectionHead index="02" title="运行状态与技术栈" />
          <div data-reveal>
            <p className="eyebrow mb-4">此刻的运行状态</p>
            <ApiStatusList />
          </div>
          <dl className="mt-12 border-t border-line" data-reveal>
            {STACK.map(([k, v]) => (
              <div key={k} className="grid grid-cols-[4rem_minmax(0,1fr)] gap-x-6 border-b border-line py-4 md:grid-cols-[8rem_minmax(0,1fr)]">
                <dt className="font-mono text-[0.8125rem] leading-7 text-accent-text">{k}</dt>
                <dd className="leading-7 text-fg-2">{v}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="sect">
          <SectionHead index="03" title="写得最多的方向" href="/blog" linkText="全部文章" />
          {/* 排名条：同一基线、同一颜色，数值写在条尾 */}
          <ul className="grid gap-x-16 md:grid-cols-2" data-reveal>
            {topics.map(([tag, n]) => (
              <li key={tag} className="grid grid-cols-[7rem_minmax(0,1fr)_3rem] items-center gap-x-4 py-2.5">
                <span className="truncate">{tag}</span>
                <span className="block h-1.5">
                  <span className="block h-full min-w-1 rounded-r-full bg-accent" style={{ width: `${(n / max) * 100}%` }} />
                </span>
                <span className="meta text-right">{n} 篇</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="sect mx-auto max-w-[37.5rem] text-center" data-reveal>
          <p className="eyebrow">04. 联系</p>
          <h2 className="medium-heading mt-5">GitHub 与 RSS</h2>
          <p className="mt-6 text-balance text-[1.0625rem] leading-8 text-muted">项目与这个网站的源码都在 GitHub 上；新文章可以用 RSS 订阅。</p>
          <div className="mt-12 flex flex-wrap justify-center gap-5">
            <a href={site.github} className="btn">
              GitHub · rh670892215
            </a>
            <a href="/feed.xml" className="btn">
              RSS 订阅
            </a>
          </div>
        </section>
      </div>
    </div>
  );
}
