// 书架内容层：读取 content/shelf.yaml 并校验。只在构建期调用。
import fs from "node:fs";
import path from "node:path";
import YAML from "yaml";

import { SHELF_KINDS, SHELF_STATUS, TRACKS, type ShelfItem } from "./meta";

export type { ShelfItem };

function oneOf<T extends object>(map: T, value: unknown, where: string): keyof T {
  if (typeof value !== "string" || !(value in map)) {
    throw new Error(`${where}: "${String(value)}" must be one of ${Object.keys(map).join(" | ")}`);
  }
  return value as keyof T;
}

// 构建期缓存解析结果（一次构建里会被几十个页面反复调用）。开发环境不缓存：改了 YAML 刷新页面就能看到。
const CACHE = process.env.NODE_ENV !== "development";
let cache: ShelfItem[] | undefined;

export function getShelf(): ShelfItem[] {
  if (CACHE && cache) return cache;
  const raw = YAML.parse(fs.readFileSync(path.join(process.cwd(), "content/shelf.yaml"), "utf8"));
  const seen = new Set<string>();
  cache = (raw?.items ?? []).map((it: Record<string, unknown>, i: number): ShelfItem => {
    const where = `shelf.yaml items[${i}]`;
    if (typeof it.id !== "string" || !/^[a-z0-9-]+$/.test(it.id)) throw new Error(`${where}: invalid id`);
    if (seen.has(it.id)) throw new Error(`${where}: duplicate id "${it.id}"`);
    seen.add(it.id);
    if (typeof it.title !== "string" || typeof it.author !== "string" || typeof it.desc !== "string") {
      throw new Error(`${where} (${it.id}): title, author and desc are required`);
    }
    return {
      id: it.id,
      title: it.title,
      author: it.author,
      kind: oneOf(SHELF_KINDS, it.kind, `${where}.kind`),
      status: oneOf(SHELF_STATUS, it.status, `${where}.status`),
      tracks: (Array.isArray(it.tracks) ? it.tracks : []).map((t) => oneOf(TRACKS, t, `${where}.tracks`)),
      desc: it.desc,
      note: typeof it.note === "string" ? it.note : undefined,
      url: typeof it.url === "string" ? it.url : undefined,
      post: typeof it.post === "string" ? it.post : undefined,
    };
  });
  return cache!;
}

export function getShelfItem(id: string): ShelfItem {
  const item = getShelf().find((x) => x.id === id);
  if (!item) throw new Error(`unknown shelf item "${id}"`);
  return item;
}
