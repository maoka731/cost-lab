"use client";

// 單色圖表：米白線條、虛線格線、淡底色，與參考圖的線條插畫風格一致。
import { useEffect, useRef, useState } from "react";
import { DIM_ICON, IconBento, IconCoffee, IconTicket } from "@/components/illustrations";
import type { MonthStats, SpendKind } from "@/lib/tickets";
import { DIM_LABEL, DIM_ORDER, type Dim, type DimScores } from "@/lib/wish";

const nt = new Intl.NumberFormat("zh-TW", { maximumFractionDigits: 0 });

/* ── 雷達圖：四個維度 ── */

const ANGLE: Record<Dim, number> = {
  necessity: -90,
  utility: 0,
  value: 90,
  comfort: 180,
};

function polar(cx: number, cy: number, r: number, deg: number): [number, number] {
  const rad = (deg * Math.PI) / 180;
  return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
}

export function RadarChart({
  scores,
  mini = false,
  className = "",
}: {
  scores: DimScores;
  mini?: boolean;
  className?: string;
}) {
  const [hover, setHover] = useState<Dim | null>(null);
  const W = mini ? 120 : 400;
  const H = mini ? 120 : 320;
  const cx = W / 2;
  const cy = H / 2;
  const R = mini ? 50 : 100;

  const ring = (f: number) => DIM_ORDER.map((d) => polar(cx, cy, R * f, ANGLE[d]).join(",")).join(" ");
  const pts = DIM_ORDER.map((d) => polar(cx, cy, (R * scores[d]) / 100, ANGLE[d]));
  const summary = DIM_ORDER.map((d) => `${DIM_LABEL[d].zh} ${scores[d]}`).join("、");

  return (
    <figure className={`relative ${className}`}>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`四維雷達圖：${summary}`}>
        {/* 底色與格線 */}
        <polygon points={ring(1)} fill="var(--paper)" fillOpacity={0.04} stroke="var(--line)" strokeWidth={mini ? 1 : 1.5} />
        {[0.25, 0.5, 0.75].map((f) => (
          <polygon key={f} points={ring(f)} fill="none" stroke="var(--line)" strokeDasharray={mini ? "1 3" : "2 4"} />
        ))}
        {DIM_ORDER.map((d) => {
          const [x, y] = polar(cx, cy, R, ANGLE[d]);
          return <line key={d} x1={cx} y1={cy} x2={x} y2={y} stroke="var(--line)" strokeDasharray={mini ? "1 3" : "2 4"} />;
        })}

        {/* 資料 */}
        <polygon
          points={pts.map((p) => p.join(",")).join(" ")}
          fill="var(--paper)"
          fillOpacity={0.14}
          stroke="var(--paper)"
          strokeWidth={mini ? 1.25 : 2}
          strokeLinejoin="round"
          className="radar-grow"
          style={{ transformOrigin: `${cx}px ${cy}px` }}
        />
        {pts.map(([x, y], i) => (
          <circle
            key={DIM_ORDER[i]}
            cx={x}
            cy={y}
            r={mini ? 2.5 : hover === DIM_ORDER[i] ? 6 : 4.5}
            fill="var(--paper)"
            stroke="var(--ink)"
            strokeWidth={mini ? 1 : 2}
          />
        ))}

        {/* 標籤 */}
        {!mini &&
          DIM_ORDER.map((d) => {
            const [x, y] = polar(cx, cy, R + 26, ANGLE[d]);
            const anchor = d === "utility" ? "start" : d === "comfort" ? "end" : "middle";
            const dx = d === "utility" ? -12 : d === "comfort" ? 12 : 0;
            const dy = d === "necessity" ? -4 : d === "value" ? 12 : 4;
            return (
              <text
                key={d}
                x={x + dx}
                y={y + dy}
                textAnchor={anchor}
                className="fill-[var(--paper)] font-display text-[13px] tracking-[0.12em]"
              >
                {DIM_LABEL[d].zh}
                <tspan className="fill-[var(--muted)]"> {scores[d]}</tspan>
              </text>
            );
          })}

        {/* 滑鼠感應區 */}
        {!mini &&
          pts.map(([x, y], i) => (
            <circle
              key={`hit-${DIM_ORDER[i]}`}
              cx={x}
              cy={y}
              r={14}
              fill="transparent"
              onMouseEnter={() => setHover(DIM_ORDER[i])}
              onMouseLeave={() => setHover(null)}
            />
          ))}
      </svg>

      {!mini && hover && (
        <div
          role="tooltip"
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-[calc(100%+14px)] border border-line bg-ink-deep px-3 py-2 text-[11px] whitespace-nowrap shadow-lg"
          style={{
            left: `${(pts[DIM_ORDER.indexOf(hover)][0] / W) * 100}%`,
            top: `${(pts[DIM_ORDER.indexOf(hover)][1] / H) * 100}%`,
          }}
        >
          <p className="font-display text-sm">
            {DIM_LABEL[hover].zh} {scores[hover]}
          </p>
          <p className="text-muted">{DIM_LABEL[hover].desc}</p>
        </div>
      )}

      {!mini && (
        <div className="sr-only">
          <table>
            <caption>四維分數</caption>
            <tbody>
              {DIM_ORDER.map((d) => (
                <tr key={d}>
                  <th>{DIM_LABEL[d].zh}</th>
                  <td>{scores[d]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </figure>
  );
}

/* ── 四維分數條（雷達圖旁的明細） ── */
export function DimBars({ scores }: { scores: DimScores }) {
  return (
    <ul className="space-y-4">
      {DIM_ORDER.map((d) => {
        const Icon = DIM_ICON[d];
        return (
          <li key={d}>
            <div className="flex items-baseline justify-between gap-3 text-xs">
              <span className="flex items-center gap-2">
                <Icon className="size-3.5 text-muted" />
                <span>{DIM_LABEL[d].zh}</span>
                <span className="hidden text-muted sm:inline">· {DIM_LABEL[d].desc}</span>
              </span>
              <span className="font-display text-base">{scores[d]}</span>
            </div>
            <div className="mt-1.5 h-[3px] bg-line">
              <div className="h-full bg-paper transition-[width] duration-700" style={{ width: `${scores[d]}%` }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/* ── 划算：每次使用成本 + 預算佔比 ── */
export function ValueStats({
  price,
  usesPerMonth,
  lifespanMonths,
  budget,
  onOpenSettings,
}: {
  price: number;
  usesPerMonth: number;
  lifespanMonths: number;
  budget: number | null;
  onOpenSettings: () => void;
}) {
  const totalUses = Math.max(1, Math.round(usesPerMonth * lifespanMonths));
  const perUse = price / totalUses;
  const ratio = budget ? price / budget : null;

  return (
    <div className="grid gap-8 sm:grid-cols-2">
      <div>
        <p className="text-xs text-muted">每次使用成本</p>
        <p className="mt-2 font-display text-4xl font-medium">
          NT$ {perUse < 10 ? perUse.toFixed(1) : nt.format(perUse)}
        </p>
        <p className="mt-2 text-xs leading-relaxed text-muted">
          預估每月 {usesPerMonth < 1 ? usesPerMonth.toFixed(1) : Math.round(usesPerMonth)} 次 × {lifespanMonths} 個月
          ＝ 共約 {nt.format(totalUses)} 次
        </p>
      </div>
      <div>
        <p className="text-xs text-muted">佔每月規劃零用錢</p>
        {ratio === null ? (
          <p className="mt-3 text-xs leading-relaxed text-muted">
            在{" "}
            <button type="button" onClick={onOpenSettings} className="text-paper underline underline-offset-4">
              櫃台設定
            </button>{" "}
            填入每月規劃零用錢，就能看到這筆錢佔了多少。
          </p>
        ) : (
          <>
            <p className="mt-2 font-display text-4xl font-medium">{Math.round(ratio * 100)}%</p>
            <div className="relative mt-3 h-[3px] bg-line" aria-hidden>
              <div className="h-full bg-paper" style={{ width: `${Math.min(100, ratio * 100)}%` }} />
            </div>
            <p className="mt-2 text-xs text-muted">
              {ratio > 1
                ? `等於 ${ratio.toFixed(1)} 個月的零用錢`
                : `買了之後，這個月的零用錢還剩 NT$ ${nt.format(budget! - price)}`}
            </p>
          </>
        )}
      </div>
    </div>
  );
}

/* ── 冷靜期日曆 ── */
const WEEKDAY = ["日", "一", "二", "三", "四", "五", "六"];

export function formatDay(date: Date) {
  return `${date.getMonth() + 1}/${date.getDate()}（${WEEKDAY[date.getDay()]}）`;
}

export function CooldownCalendar({ days }: { days: number }) {
  if (days <= 0) {
    return <p className="text-xs text-muted">不需要冷靜期，想好了就可以下單。</p>;
  }
  const decide = new Date();
  decide.setDate(decide.getDate() + days);
  const label = formatDay(decide);

  return (
    <div>
      <ol className="flex flex-wrap gap-1.5" aria-label={`冷靜期 ${days} 天，${label} 開封`}>
        {Array.from({ length: days }, (_, i) => {
          const last = i === days - 1;
          return (
            <li
              key={i}
              aria-hidden
              className={`grid size-7 place-items-center border font-display text-[10px] ${
                last ? "border-paper bg-paper text-ink" : "border-line text-muted"
              }`}
            >
              {i + 1}
            </li>
          );
        })}
      </ol>
      <p className="mt-3 text-xs text-muted">
        <span className="text-paper">{label}</span> 開封 · 到時候還想要，再買也不遲
      </p>
    </div>
  );
}

/* ── 價格換算：這筆錢等於多少日常小東西 ── */
const EQUIVALENTS = [
  { unit: 60, label: "杯超商咖啡", Icon: IconCoffee },
  { unit: 100, label: "個便當", Icon: IconBento },
  { unit: 320, label: "張電影票", Icon: IconTicket },
];

function formatCount(n: number) {
  if (n < 10) return n.toFixed(1).replace(/\.0$/, "");
  return nt.format(n);
}

export function PriceEquivalents({ price }: { price: number }) {
  if (!(price > 0)) {
    return <p className="text-xs text-muted">輸入價格後，這裡會換算成日常花費。</p>;
  }
  return (
    <ul className="space-y-2.5">
      {EQUIVALENTS.map(({ unit, label, Icon }) => (
        <li key={label} className="flex items-center gap-3 text-xs">
          <Icon className="size-5 shrink-0 text-muted" />
          <span className="font-display text-lg leading-none">{formatCount(price / unit)}</span>
          <span className="text-muted">{label}</span>
        </li>
      ))}
    </ul>
  );
}

/* ── 近幾個月的消費結構（分組長條圖） ── */

export const SPEND_META: Record<SpendKind, { label: string; swatch: string; fill: string }> = {
  wise: { label: "花在刀口上", swatch: "bg-paper", fill: "var(--paper)" },
  impulse: { label: "衝動消費", swatch: "bg-accent", fill: "var(--accent)" },
  blocked: { label: "阻止的衝動", swatch: "bg-stone", fill: "var(--stone)" },
};
const SPEND_ORDER: SpendKind[] = ["blocked", "wise", "impulse"];
// 欲望金額是「指標」（想買了多少），用空心長條；後面三個是實際行動，用實心
type BarKey = "desire" | SpendKind;
const BAR_ORDER: BarKey[] = ["desire", ...SPEND_ORDER];
export const DESIRE_META = { label: "欲望金額", swatch: "border border-paper bg-transparent" };
const barLabel = (k: BarKey) => (k === "desire" ? DESIRE_META.label : SPEND_META[k].label);
const barSwatch = (k: BarKey) => (k === "desire" ? DESIRE_META.swatch : SPEND_META[k].swatch);

const compact = (n: number) => (n >= 10000 ? `${(n / 10000).toFixed(n >= 100000 ? 0 : 1)}萬` : nt.format(n));

function niceMax(v: number) {
  if (v <= 0) return 1000;
  const p = 10 ** Math.floor(Math.log10(v));
  return Math.ceil(v / p / 2) * 2 * p;
}

export function MonthlyBars({
  data,
  selected,
  onSelect,
}: {
  data: MonthStats[];
  selected: string;
  onSelect: (key: string) => void;
}) {
  const [hover, setHover] = useState<number | null>(null);
  // 依容器實際寬度排版（1 單位 = 1px），手機上文字才不會被縮得太小
  const figRef = useRef<HTMLElement>(null);
  const [W, setW] = useState(560);
  useEffect(() => {
    const el = figRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setW(Math.max(280, Math.round(entry.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const H = 220;
  const pad = { top: 16, right: 8, bottom: 30, left: 44 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;
  const max = niceMax(Math.max(0, ...data.flatMap((m) => BAR_ORDER.map((k) => m[k].amount))));
  const groupW = plotW / data.length;
  const n = BAR_ORDER.length;
  const barW = Math.max(4, Math.min(14, (groupW - 16 - (n - 1) * 2) / n));
  const y = (v: number) => pad.top + plotH - (v / max) * plotH;
  const label = (key: string) => `${Number(key.split("-")[1])}月`;

  return (
    <figure ref={figRef} className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="近幾個月的欲望金額，以及阻止的衝動、花在刀口上與衝動消費金額">
        {[0, 0.5, 1].map((f) => (
          <g key={f}>
            <line
              x1={pad.left}
              x2={W - pad.right}
              y1={y(max * f)}
              y2={y(max * f)}
              stroke="var(--line)"
              strokeDasharray={f === 0 ? undefined : "2 4"}
            />
            <text x={pad.left - 8} y={y(max * f) + 4} textAnchor="end" className="fill-[var(--muted)] font-display text-[10px]">
              {compact(max * f)}
            </text>
          </g>
        ))}

        {data.map((m, i) => {
          const gx = pad.left + i * groupW;
          const active = m.key === selected;
          const start = gx + (groupW - (barW * n + (n - 1) * 2)) / 2;
          return (
            <g key={m.key}>
              {active && <rect x={gx + 2} y={pad.top - 6} width={groupW - 4} height={plotH + 6} fill="var(--paper)" opacity={0.05} />}
              {BAR_ORDER.map((k, j) => {
                const v = m[k].amount;
                const h = Math.max(0, y(0) - y(v));
                // 實際行動和欲望之間多留一點空隙
                const x = start - 1 + j * (barW + 2) + (j > 0 ? 2 : 0);
                const r = Math.min(3, h, barW / 2);
                const d = `M${x},${y(0)} V${y(0) - h + r} q0,-${r} ${r},-${r} H${x + barW - r} q${r},0 ${r},${r} V${y(0)} Z`;
                const dim = hover === null || hover === i ? 1 : 0.45;
                if (h <= 0) return null;
                return k === "desire" ? (
                  <path key={k} d={d} fill="var(--paper)" fillOpacity={0.06} stroke="var(--paper)" strokeWidth={1.25} opacity={dim} />
                ) : (
                  <path key={k} d={d} fill={SPEND_META[k].fill} opacity={dim} />
                );
              })}
              <text
                x={gx + groupW / 2}
                y={H - 8}
                textAnchor="middle"
                className={`font-display text-[11px] tracking-wider ${active ? "fill-[var(--paper)]" : "fill-[var(--muted)]"}`}
              >
                {label(m.key)}
              </text>
              {/* 感應區：滑過看明細、點擊切換月份 */}
              <rect
                x={gx}
                y={pad.top - 6}
                width={groupW}
                height={plotH + 36}
                fill="transparent"
                className="cursor-pointer"
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
                onClick={() => onSelect(m.key)}
              />
            </g>
          );
        })}
      </svg>

      {hover !== null && (
        <div
          role="tooltip"
          className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 border border-line bg-ink-deep px-3 py-2 text-[11px] whitespace-nowrap shadow-lg"
          style={{ left: `${((pad.left + (hover + 0.5) * groupW) / W) * 100}%` }}
        >
          <p className="font-display tracking-[0.15em] text-muted">{label(data[hover].key)}</p>
          {BAR_ORDER.map((k) => (
            <p key={k} className={`flex items-center gap-2 ${k === "desire" ? "mb-1 border-b border-line-soft pb-1" : ""}`}>
              <span className={`size-2 ${barSwatch(k)}`} />
              {barLabel(k)} NT$ {nt.format(data[hover][k].amount)}
            </p>
          ))}
        </div>
      )}

      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted">
        {BAR_ORDER.map((k) => (
          <li key={k} className="flex items-center gap-2">
            <span aria-hidden className={`size-2.5 rounded-[2px] ${barSwatch(k)}`} />
            {barLabel(k)}
            {k === "desire" && <span aria-hidden className="ml-3 h-3 w-px bg-line" />}
          </li>
        ))}
      </ul>

      <div className="sr-only">
        <table>
          <caption>每月金額</caption>
          <thead>
            <tr>
              <th>月份</th>
              {BAR_ORDER.map((k) => (
                <th key={k}>{barLabel(k)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((m) => (
              <tr key={m.key}>
                <td>{label(m.key)}</td>
                {BAR_ORDER.map((k) => (
                  <td key={k}>NT$ {m[k].amount}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
