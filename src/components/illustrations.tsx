// 單色線條插圖與圖示（呼應參考圖中的白色線條剪影）
import type { Category, Dim } from "@/lib/wish";

type SvgProps = { className?: string };

const stroke = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

/* ── 主視覺：寄物櫃牆，一格打開，裡面放著購物袋，外面掛著鑰匙 ── */
export function LockerWall({ className = "" }: SvgProps) {
  const x0 = 24;
  const y0 = 24;
  const cw = 104;
  const ch = 92;
  const cells = Array.from({ length: 9 }, (_, i) => ({
    i,
    x: x0 + (i % 3) * cw,
    y: y0 + Math.floor(i / 3) * ch,
  }));
  const open = 4; // 中間那格是打開的

  return (
    <svg viewBox="0 0 360 330" className={className} role="img" aria-label="一面寄物櫃，中間一格打開，裡面放著購物袋">
      {/* 櫃體 */}
      <rect x={x0 - 8} y={y0 - 8} width={cw * 3 + 16} height={ch * 3 + 16} {...stroke} />
      <line x1={x0 - 22} y1={y0 + ch * 3 + 30} x2={x0 + cw * 3 + 22} y2={y0 + ch * 3 + 30} {...stroke} />
      <line x1={x0 + 6} y1={y0 + ch * 3 + 8} x2={x0 + 6} y2={y0 + ch * 3 + 30} {...stroke} />
      <line x1={x0 + cw * 3 - 6} y1={y0 + ch * 3 + 8} x2={x0 + cw * 3 - 6} y2={y0 + ch * 3 + 30} {...stroke} />

      {cells.map(({ i, x, y }) =>
        i === open ? (
          <g key={i}>
            {/* 打開的格子內部 */}
            <rect x={x + 5} y={y + 5} width={cw - 10} height={ch - 10} fill="var(--ink-deep)" stroke="currentColor" strokeWidth={1.5} />
            <line x1={x + 5} y1={y + ch - 22} x2={x + cw - 5} y2={y + ch - 22} stroke="currentColor" strokeOpacity={0.35} />
            {/* 購物袋剪影 */}
            <g transform={`translate(${x + cw / 2 - 20} ${y + 18})`}>
              <path d="M12 14 C12 2 28 2 28 14" {...stroke} />
              <path d="M4 14 H36 L39 52 H1 Z" fill="currentColor" />
              <path d="M20 26 c-3-4-9-2-8 3 c1 4 8 8 8 8 s7-4 8-8 c1-5-5-7-8-3z" fill="var(--ink)" />
            </g>
            {/* 往外打開的門 */}
            <path
              d={`M${x + 5} ${y + 5} L${x - 34} ${y - 6} L${x - 34} ${y + ch + 6} L${x + 5} ${y + ch - 5} Z`}
              fill="var(--ink)"
              stroke="currentColor"
              strokeWidth={1.5}
              strokeLinejoin="round"
            />
            <circle cx={x - 26} cy={y + ch / 2} r={2.5} {...stroke} />
            <path d={`M${x - 22} ${y + 12} L${x - 2} ${y + 17}`} {...stroke} strokeOpacity={0.5} />
            <path d={`M${x - 22} ${y + 18} L${x - 2} ${y + 23}`} {...stroke} strokeOpacity={0.5} />
          </g>
        ) : (
          <g key={i}>
            <rect x={x + 5} y={y + 5} width={cw - 10} height={ch - 10} {...stroke} />
            {/* 號碼牌 */}
            <rect x={x + 14} y={y + 14} width={24} height={13} {...stroke} strokeWidth={1} />
            <text x={x + 26} y={y + 24} textAnchor="middle" className="fill-current font-display text-[9px] tracking-wider">
              {String(i + 1).padStart(2, "0")}
            </text>
            {/* 通風口 */}
            {[0, 1, 2].map((k) => (
              <line key={k} x1={x + cw - 42} y1={y + 16 + k * 5} x2={x + cw - 16} y2={y + 16 + k * 5} stroke="currentColor" strokeOpacity={0.45} />
            ))}
            {/* 鑰匙孔 */}
            <circle cx={x + cw - 20} cy={y + ch / 2 + 6} r={3} {...stroke} />
            <line x1={x + cw - 20} y1={y + ch / 2 + 9} x2={x + cw - 20} y2={y + ch / 2 + 14} {...stroke} />
          </g>
        ),
      )}

      {/* 掛在 09 號櫃上的鑰匙與紅色吊牌 */}
      <g transform={`translate(${x0 + cw * 3 - 20} ${y0 + ch * 2 + ch / 2 + 6})`}>
        <path d="M0 3 L0 22" {...stroke} />
        <circle cx={0} cy={28} r={6} {...stroke} />
        <path d="M0 34 L0 52 M0 44 L5 44 M0 49 L4 49" {...stroke} />
        <path d="M-2 22 L-16 40" stroke="currentColor" strokeWidth={1} />
        <g transform="translate(-30 40) rotate(18)">
          <rect x={0} y={0} width={30} height={18} rx={2} fill="var(--accent)" />
          <circle cx={5} cy={9} r={1.8} fill="var(--ink)" />
          <text x={18} y={12.5} textAnchor="middle" className="fill-[var(--paper)] font-display text-[8px] tracking-wider">
            WANT
          </text>
        </g>
      </g>
    </svg>
  );
}

/* ── 通用線條圖示 ── */
function LineIcon({ d, className = "", children }: { d: string[]; className?: string; children?: React.ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      {d.map((path) => (
        <path key={path} {...stroke} d={path} />
      ))}
      {children}
    </svg>
  );
}

/* ── 四個分析維度 ── */
export const DIM_ICON: Record<Dim, (p: SvgProps) => React.JSX.Element> = {
  necessity: (p) => (
    <LineIcon
      {...p}
      d={["M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94z"]}
    />
  ),
  utility: (p) => (
    <LineIcon {...p} d={["m17 2 4 4-4 4", "M3 11v-1a4 4 0 0 1 4-4h14", "m7 22-4-4 4-4", "M21 13v1a4 4 0 0 1-4 4H3"]} />
  ),
  value: (p) => (
    <LineIcon
      {...p}
      d={["M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"]}
    >
      <circle {...stroke} cx="7.5" cy="7.5" r="1" />
    </LineIcon>
  ),
  comfort: (p) => (
    <LineIcon
      {...p}
      d={["M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"]}
    />
  ),
};

/* ── 商品分類（寄物單沒有照片時的代表圖示） ── */
export const CATEGORY_ICON: Record<Category, (p: SvgProps) => React.JSX.Element> = {
  tech: (p) => (
    <LineIcon
      {...p}
      d={["M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3"]}
    />
  ),
  fashion: (p) => (
    <LineIcon
      {...p}
      d={["M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z"]}
    />
  ),
  pet: (p) => (
    <LineIcon
      {...p}
      d={[
        "M12 5c.67 0 1.35.09 2 .26 1.78-2 5.03-2.84 6.42-2.26 1.4.58-.42 7-.42 7 .57 1.07 1 2.24 1 3.44C21 17.9 16.97 21 12 21s-9-3-9-7.56c0-1.25.5-2.4 1-3.44 0 0-1.89-6.42-.5-7 1.39-.58 4.72.23 6.5 2.23A9.04 9.04 0 0 1 12 5Z",
        "M8 14v.5",
        "M16 14v.5",
        "M11.25 16.25h1.5L12 17l-.75-.75Z",
      ]}
    />
  ),
  home: (p) => (
    <LineIcon
      {...p}
      d={[
        "M20 9V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v3",
        "M2 16a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-5a2 2 0 0 0-4 0v1.5a.5.5 0 0 1-.5.5h-11a.5.5 0 0 1-.5-.5V11a2 2 0 0 0-4 0z",
        "M4 18v2",
        "M20 18v2",
      ]}
    />
  ),
  beauty: (p) => <LineIcon {...p} d={["M10 2h4v4h-4z", "M7 6h10v14a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2z", "M7 11h10"]} />,
  food: (p) => (
    <LineIcon
      {...p}
      d={[
        "M12 21a9 9 0 0 0 9-9H3a9 9 0 0 0 9 9Z",
        "M7 21h10",
        "M11.25 3c.27.1.8.53.74 1.36-.05.83-.93 1.2-.98 2.02-.06.78.33 1.24.72 1.62",
        "M15.25 3c.27.1.8.53.74 1.36-.05.83-.93 1.2-.98 2.02-.06.78.33 1.24.72 1.62",
        "M7.25 3c.27.1.8.53.74 1.36-.05.83-.93 1.2-.98 2.02-.06.78.33 1.24.72 1.62",
      ]}
    />
  ),
  hobby: (p) => (
    <LineIcon
      {...p}
      d={[
        "M6 11h4",
        "M8 9v4",
        "M15 12h.01",
        "M18 10h.01",
        "M17.32 5H6.68a4 4 0 0 0-3.978 3.59C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258A4 4 0 0 0 17.32 5z",
      ]}
    />
  ),
  other: (p) => <IconBag {...p} />,
};

export function IconBag(p: SvgProps) {
  return <LineIcon {...p} d={["M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z", "M3 6h18", "M16 10a4 4 0 0 1-8 0"]} />;
}

export function IconCamera(p: SvgProps) {
  return (
    <LineIcon
      {...p}
      d={["M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z"]}
    >
      <circle {...stroke} cx="12" cy="13" r="3" />
    </LineIcon>
  );
}

export function IconSettings(p: SvgProps) {
  return (
    <LineIcon
      {...p}
      d={[
        "M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915",
      ]}
    >
      <circle {...stroke} cx="12" cy="12" r="3" />
    </LineIcon>
  );
}

/* ── 價格換算用的生活物件 ── */
export function IconCoffee({ className = "" }: SvgProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path {...stroke} d="M6 2v2M10 2v2M14 2v2" />
      <path {...stroke} d="M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1" />
    </svg>
  );
}

export function IconBento({ className = "" }: SvgProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path {...stroke} d="M3 9h18v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <path {...stroke} d="M3 9l2-4h14l2 4" />
      <path {...stroke} d="M12 9v11M12 14h9" />
    </svg>
  );
}

export function IconTicket({ className = "" }: SvgProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path {...stroke} d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" />
      <path {...stroke} d="M13 5v2M13 11v2M13 17v2" />
    </svg>
  );
}

/* ── 對話中櫃台人員的頭像：一把鑰匙 ── */
export function IconKey({ className = "" }: SvgProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <circle {...stroke} cx="8" cy="15" r="4" />
      <path {...stroke} d="m10.85 12.15 8.65-8.65M18 5l2 2M15 8l2 2" />
    </svg>
  );
}

export function IconSend({ className = "" }: SvgProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path {...stroke} d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}
