import rehypeShiki from "@shikijs/rehype";
import type { Element, Root } from "hast";
import { toString } from "hast-util-to-string";
import rehypeSlug from "rehype-slug";
import rehypeStringify from "rehype-stringify";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";
import { visit } from "unist-util-visit";

export type TocItem = { depth: 2 | 3; id: string; text: string };

// 正文中的相对图片路径（./fig-01.webp）指向文章目录，构建时被同步到 /assets/blog/<slug>/
function rehypePostImages(slug: string) {
  return (tree: Root) => {
    visit(tree, "element", (node: Element) => {
      if (node.tagName !== "img") return;
      const src = String(node.properties.src ?? "");
      if (!/^([a-z]+:)?\/\//i.test(src) && !src.startsWith("/")) {
        node.properties.src = `/assets/blog/${slug}/${src.replace(/^\.\//, "")}`;
      }
      node.properties.loading = "lazy";
      node.properties.decoding = "async";
    });
  };
}

function rehypeCollectToc(toc: TocItem[]) {
  return (tree: Root) => {
    visit(tree, "element", (node: Element) => {
      if ((node.tagName === "h2" || node.tagName === "h3") && node.properties.id) {
        toc.push({
          depth: node.tagName === "h2" ? 2 : 3,
          id: String(node.properties.id),
          text: toString(node),
        });
      }
    });
  };
}

// 构建期把 Markdown 渲染为 HTML。不开启原始 HTML 透传（remark-rehype 默认丢弃），
// 因此输出可以安全地直接插入页面。
export async function renderMarkdown(source: string, slug: string) {
  const toc: TocItem[] = [];
  const file = await unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkRehype)
    .use(rehypeSlug)
    .use(rehypePostImages, slug)
    .use(rehypeCollectToc, toc)
    .use(rehypeShiki, {
      themes: { light: "github-light", dark: "github-dark" },
      defaultLanguage: "text",
      fallbackLanguage: "text",
    })
    .use(rehypeStringify)
    .process(source);
  return { html: String(file), toc };
}
