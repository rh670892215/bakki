// 项目数据。代码规模为 2026-12 统计的仓库源码行数（不含生成文件）。
export type Project = {
  slug: string;
  name: string;
  kind: string;
  summary: string;
  stack: string;
  size: string;
  year: string;
  repo: string;
  post?: string; // 对应的博客文章 slug
  reference?: { label: string; url: string }; // 参考的教程（如实注明）
  featured?: boolean;
};

const geektutu = (path: string, name: string) => ({ label: `geektutu · ${name}`, url: `https://geektutu.com/post/${path}.html` });

export const projects: Project[] = [
  {
    slug: "gbank",
    name: "Gbank",
    kind: "Web 框架",
    summary: "从 net/http 起步的 Web 框架：前缀树动态路由、路由分组、中间件链与模板渲染。",
    stack: "Go · net/http",
    size: "≈ 2,000 行 Go",
    year: "2023",
    repo: "https://github.com/rh670892215/Gbank",
    post: "go-web-framework",
    reference: geektutu("gee", "Gee"),
    featured: true,
  },
  {
    slug: "gbankrpc",
    name: "GBankRPC",
    kind: "RPC 框架",
    summary: "可插拔编解码、服务注册与发现、超时控制、HTTP 协议支持，以及带负载均衡的客户端。",
    stack: "Go · encoding/gob · JSON",
    size: "≈ 1,900 行 Go",
    year: "2023",
    repo: "https://github.com/rh670892215/GBankRPC",
    post: "go-rpc",
    reference: geektutu("geerpc", "GeeRPC"),
    featured: true,
  },
  {
    slug: "gemmaorm",
    name: "GemmaORM",
    kind: "ORM 框架",
    summary: "基于反射的对象关系映射：SQL 子句构造器、数据库方言抽象（已实现 SQLite）、Session、事务与钩子。",
    stack: "Go · database/sql · SQLite",
    size: "≈ 1,100 行 Go",
    year: "2023",
    repo: "https://github.com/rh670892215/GemmaORM",
    post: "go-orm",
    reference: geektutu("geeorm", "GeeORM"),
    featured: true,
  },
  {
    slug: "gemmacache",
    name: "GemmaCache",
    kind: "分布式缓存",
    summary: "LRU 淘汰、一致性哈希选节点、single flight 防缓存击穿，从单机缓存演进到多节点分布式缓存。",
    stack: "Go · HTTP · 一致性哈希",
    size: "≈ 2,200 行 Go",
    year: "2023",
    repo: "https://github.com/rh670892215/GemmaCache",
    post: "go-distributed-cache",
    reference: geektutu("geecache", "GeeCache"),
    featured: true,
  },
  {
    slug: "my-redis-lock",
    name: "my_redis_lock",
    kind: "分布式锁",
    summary: "基于 Redis 的分布式锁：SET NX 加过期时间加锁、Lua 脚本原子释放、自动续期。",
    stack: "Go · Redis · Lua",
    size: "≈ 570 行 Go",
    year: "2023",
    repo: "https://github.com/rh670892215/my_redis_lock",
    post: "distributed-lock",
  },
  {
    slug: "net-work",
    name: "net_work",
    kind: "网络编程实验",
    summary: "Linux 网络编程实验集：epoll、广播、DNS、带外数据、进程与进程间通信等。",
    stack: "C · Linux socket",
    size: "≈ 4,200 行 C",
    year: "2023",
    repo: "https://github.com/rh670892215/net_work",
    post: "network-programming",
  },
  {
    slug: "my-go-stl",
    name: "my_go_stl",
    kind: "数据结构",
    summary: "用 Go 泛型实现的数据结构库，包括 Redis 同款跳表。",
    stack: "Go · 泛型",
    size: "≈ 600 行 Go",
    year: "2023",
    repo: "https://github.com/rh670892215/my_go_stl",
    post: "go-skiplist",
  },
];
