// 关于页的个人介绍：可选的 content/about.md。文件不存在或正文为空时，关于页不显示这一节。
// 这是代表站主本人的文案，只能由站主撰写（见 AGENTS.md R12）；写法与博客正文相同，不需要 front matter。
// 只在构建期调用。
import fs from "node:fs";
import path from "node:path";
import { renderMarkdown } from "@/features/blog/markdown";

export async function getAboutHtml(): Promise<string | null> {
  const file = path.join(process.cwd(), "content/about.md");
  if (!fs.existsSync(file)) return null;
  const source = fs.readFileSync(file, "utf8").trim();
  if (!source) return null;
  return (await renderMarkdown(source, "about")).html;
}
