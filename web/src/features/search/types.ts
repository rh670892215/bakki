// 站内搜索条目：不依赖 Node API，客户端的搜索面板与服务端的索引生成共用。
export type SearchEntry = {
  title: string;
  href: string;
  kind: string; // 页面 | 文章 | 学习阶段 | 学习主题 | 项目 | 书架 | 面试
  sub?: string; // 补充信息：标签、所属路线、作者等，也参与匹配
};
