import rehypeShiki from "@shikijs/rehype";
import type { Element, Root } from "hast";
import { toString } from "hast-util-to-string";
import rehypeRaw from "rehype-raw";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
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

// 宽表格在窄屏上横向滚动，而不是撑破页面
function rehypeScrollableTables() {
  return (tree: Root) => {
    visit(tree, "element", (node: Element, index, parent) => {
      if (node.tagName !== "table" || !parent || index === undefined) return;
      parent.children[index] = {
        type: "element",
        tagName: "div",
        properties: { className: ["table-wrap"] },
        children: [node],
      };
      return "skip";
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

// 允许文章内嵌 HTML（表格、折叠块等），但按 GitHub 的白名单过滤：剔除 script、事件属性、
// javascript: 链接与内联样式，未知标签去壳留文字。额外放行 <mark> 用于高亮。
const sanitizeSchema = {
  ...defaultSchema,
  tagNames: [...(defaultSchema.tagNames ?? []), "mark"],
};

// 构建期把 Markdown 渲染为 HTML。原始 HTML 先解析再过滤，因此输出可以安全地插入页面。
// 顺序要点：sanitize 在 slug / shiki 之前，否则会把生成的 id 与高亮样式一并过滤掉。
export async function renderMarkdown(source: string, slug: string) {
  const toc: TocItem[] = [];
  const file = await unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeRaw)
    .use(rehypeSanitize, sanitizeSchema)
    .use(rehypeSlug)
    .use(rehypePostImages, slug)
    .use(rehypeScrollableTables)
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
