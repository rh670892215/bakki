// 书架的类型与标签常量：不依赖 Node API，可同时被服务端与客户端组件引用。
export const SHELF_KINDS = { book: "书", course: "课程", doc: "文档", video: "视频", qbank: "题库" } as const;
export const SHELF_STATUS = { read: "读过", reading: "在读", want: "想读" } as const;
export const TRACKS = { backend: "后端", frontend: "前端", ai: "AI", general: "通用" } as const;

export type ShelfItem = {
  id: string;
  title: string;
  author: string;
  kind: keyof typeof SHELF_KINDS;
  status: keyof typeof SHELF_STATUS;
  tracks: (keyof typeof TRACKS)[];
  desc: string;
  note?: string;
  url?: string;
  post?: string;
};
