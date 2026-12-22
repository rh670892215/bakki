// 精选项目的线稿示意图：每个项目一张，画的是它最核心的那个机制。纯 SVG，颜色跟随强调色。
// 图里的路由、消息格式、字段名都取自对应的实现笔记（博客里讲这个项目的那篇文章）。
const VIEW = "0 0 580 362";
const mono = { fontFamily: "var(--font-mono)", fontSize: 13, fill: "currentColor", stroke: "none" } as const;

function Box({ x, y, w, h = 30, label, dashed = false }: { x: number; y: number; w: number; h?: number; label: string; dashed?: boolean }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx="4" strokeDasharray={dashed ? "4 4" : undefined} />
      <text x={x + w / 2} y={y + h / 2 + 4.5} textAnchor="middle" {...mono}>
        {label}
      </text>
    </g>
  );
}

function Frame({ children, title }: { children: React.ReactNode; title: string }) {
  return (
    <svg viewBox={VIEW} fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <defs>
        <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M1 1.5 8 5 1 8.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
        </marker>
      </defs>
      <text x="28" y="38" {...mono} fontSize={12} opacity="0.7">
        {title}
      </text>
      {children}
    </svg>
  );
}

// Web 框架：前缀树路由。注册 /hello/:name、/assets/*filepath、/hello/b/c 三条路由后的那棵树
function TrieArt() {
  return (
    <Frame title="// trie router">
      <path d="M290 92 170 130M290 92l120 38M170 160l-70 38M170 160l70 38M410 160v38M240 228v38" opacity="0.8" />
      <Box x={262} y={62} w={56} label="/" />
      <Box x={130} y={130} w={80} label="hello" />
      <Box x={364} y={130} w={92} label="assets" />
      <Box x={60} y={198} w={80} label=":name" dashed />
      <Box x={212} y={198} w={56} label="b" />
      <Box x={354} y={198} w={112} label="*filepath" dashed />
      <Box x={212} y={266} w={56} label="c" />
      <text x="28" y="332" {...mono} fontSize={12} opacity="0.7">
        GET /hello/bank → name = bank
      </text>
    </Frame>
  );
}

// RPC 框架：客户端经注册中心发现服务端；一次连接上先发 Option，再交替发 Header 与 Body
function RpcArt() {
  return (
    <Frame title="// rpc call">
      <Box x={56} y={128} w={116} h={44} label="Client" />
      <Box x={232} y={56} w={116} h={38} label="Registry" dashed />
      <Box x={408} y={128} w={116} h={44} label="Server" />
      <path d="M172 140h232" markerEnd="url(#arrow)" />
      <path d="M408 160H176" strokeDasharray="5 5" markerEnd="url(#arrow)" />
      <path d="M114 128V75h114" strokeDasharray="5 5" markerEnd="url(#arrow)" opacity="0.8" />
      <path d="M466 128V75H352" strokeDasharray="5 5" markerEnd="url(#arrow)" opacity="0.8" />
      <text x="290" y="131" textAnchor="middle" {...mono} fontSize={12}>
        Service.Method(args)
      </text>
      <text x="290" y="180" textAnchor="middle" {...mono} fontSize={12} opacity="0.7">
        reply
      </text>
      <text x="118" y="66" textAnchor="middle" {...mono} fontSize={12} opacity="0.7">
        discover
      </text>
      <text x="462" y="66" textAnchor="middle" {...mono} fontSize={12} opacity="0.7">
        heartbeat
      </text>
      <Box x={56} y={250} w={132} h={34} label="Option" />
      <Box x={188} y={250} w={84} h={34} label="Header" dashed />
      <Box x={272} y={250} w={84} h={34} label="Body" />
      <Box x={356} y={250} w={84} h={34} label="Header" dashed />
      <Box x={440} y={250} w={84} h={34} label="Body" />
      <text x="56" y="312" {...mono} fontSize={12} opacity="0.7">
        MagicNumber · CodecType
      </text>
    </Frame>
  );
}

// ORM：用反射把结构体的字段映射成表的列，再由子句构造器按固定顺序拼出 SQL
function OrmArt() {
  const rows = [
    ["Name string", "Name text"],
    ["Age  int", "Age  integer"],
  ];
  return (
    <Frame title="// reflect: struct → table">
      <rect x="56" y="70" width="190" height="142" rx="4" />
      <rect x="334" y="70" width="190" height="142" rx="4" />
      <path d="M56 106h190M334 106h190" opacity="0.6" />
      <text x="72" y="93" {...mono}>
        type User struct
      </text>
      <text x="350" y="93" {...mono}>
        TABLE User
      </text>
      {rows.map(([field, column], i) => (
        <g key={field}>
          <text x="72" y={140 + i * 40} {...mono} xmlSpace="preserve">
            {field}
          </text>
          <text x="350" y={140 + i * 40} {...mono} xmlSpace="preserve">
            {column}
          </text>
          <path d={`M252 ${136 + i * 40}h76`} strokeDasharray="5 5" markerEnd="url(#arrow)" />
        </g>
      ))}
      {["SELECT", "WHERE", "ORDER BY", "LIMIT"].map((clause, i) => (
        <Box key={clause} x={56 + i * 117} y={250} w={117} h={34} label={clause} dashed={i % 2 === 1} />
      ))}
      <text x="56" y="312" {...mono} fontSize={12} opacity="0.7">
        clause.Build(SELECT, WHERE, ORDER, LIMIT)
      </text>
    </Frame>
  );
}

// 分布式缓存：一致性哈希环上，键顺时针落到最近的节点；每个节点内部是一条 LRU 链
function CacheArt() {
  const cx = 186;
  const cy = 190;
  const r = 104;
  const at = (deg: number, radius = r): [number, number] => {
    const rad = ((deg - 90) * Math.PI) / 180;
    return [cx + radius * Math.cos(rad), cy + radius * Math.sin(rad)];
  };
  const nodes: [number, string][] = [
    [20, "A"],
    [140, "B"],
    [255, "C"],
  ];
  const keys = [75, 110, 200, 300, 335];
  return (
    <Frame title="// consistent hashing + LRU">
      <circle cx={cx} cy={cy} r={r} opacity="0.75" />
      {keys.map((deg) => {
        const [x, y] = at(deg);
        return <circle key={deg} cx={x} cy={y} r="4" fill="var(--surface)" />;
      })}
      {nodes.map(([deg, name]) => {
        const [x, y] = at(deg);
        const [tx, ty] = at(deg, r + 24);
        return (
          <g key={name}>
            <circle cx={x} cy={y} r="8" fill="currentColor" />
            <text x={tx} y={ty + 4.5} textAnchor="middle" {...mono}>
              {name}
            </text>
          </g>
        );
      })}
      <path d="M255 138a82 82 0 0 1 8 62" strokeDasharray="5 5" markerEnd="url(#arrow)" opacity="0.8" />
      <text x={cx} y={cy + 4.5} textAnchor="middle" {...mono} fontSize={12} opacity="0.7">
        hash(key)
      </text>
      {["k7", "k3", "k9", "k1"].map((key, i) => (
        <Box key={key} x={356} y={96 + i * 44} w={130} h={34} label={key} dashed={i === 3} />
      ))}
      <text x="421" y="84" textAnchor="middle" {...mono} fontSize={12} opacity="0.7">
        LRU · 最近使用
      </text>
      <path d="M421 270v26" markerEnd="url(#arrow)" />
      <text x="421" y="318" textAnchor="middle" {...mono} fontSize={12} opacity="0.7">
        淘汰
      </text>
    </Frame>
  );
}

const ART: Record<string, () => React.ReactNode> = {
  gbank: TrieArt,
  gbankrpc: RpcArt,
  gemmaorm: OrmArt,
  gemmacache: CacheArt,
};

export const hasProjectArt = (slug: string) => slug in ART;

export function ProjectArt({ slug }: { slug: string }) {
  const Art = ART[slug];
  return Art ? <Art /> : null;
}
