"use client";

// 寄物單卡片：依判定等級（SSR / SR / R / N）呈現不同的「含金量」
import { RadarChart } from "@/components/charts";
import { CATEGORY_ICON } from "@/components/illustrations";
import type { Ticket } from "@/lib/tickets";
import { CATEGORIES, JUDGEMENTS, TIER_NAME, type Tier } from "@/lib/wish";

export type TicketFaceData = Pick<
  Ticket,
  "name" | "price" | "photo" | "category" | "type" | "tier" | "scores" | "cooldownDays"
> &
  Partial<Pick<Ticket, "no" | "createdAt" | "dueAt" | "status">>;

const STARS: Record<Tier, number> = { SSR: 5, SR: 4, R: 2, N: 1 };

const TIER_STYLE: Record<
  Tier,
  { card: string; label: string; photo: string; iconBox: string; muted: string; divider: string; radar: string }
> = {
  SSR: {
    card: "holo bg-ink-deep text-paper border border-[var(--gold)] shadow-[0_0_36px_rgb(212_178_106/0.28)]",
    label: "gold-text",
    photo: "",
    iconBox: "border-[var(--gold)]/60 text-[var(--gold-light)]",
    muted: "text-[var(--gold-light)]/70",
    divider: "border-[var(--gold)]/40",
    radar: "[--paper:var(--gold-light)] [--line:rgb(212_178_106/0.45)]",
  },
  SR: {
    card: "sheen bg-paper text-ink border-2 border-ink outline outline-1 outline-paper outline-offset-[3px]",
    label: "text-ink",
    photo: "",
    iconBox: "border-ink/40 text-ink",
    muted: "text-ink/60",
    divider: "border-ink/25",
    radar: "[--paper:#2a2a2c] [--line:rgb(42_42_44/0.3)]",
  },
  R: {
    card: "bg-ink text-paper border border-paper/60",
    label: "text-accent",
    photo: "",
    iconBox: "border-line text-paper",
    muted: "text-muted",
    divider: "border-line",
    radar: "",
  },
  N: {
    card: "bg-ink text-paper border border-line",
    label: "text-muted",
    photo: "grayscale",
    iconBox: "border-line text-muted",
    muted: "text-muted",
    divider: "border-line",
    radar: "",
  },
};

const nt = new Intl.NumberFormat("zh-TW");
const shortDate = (iso?: string) => {
  if (!iso) return "--/--";
  const d = new Date(iso);
  return `${d.getMonth() + 1}/${d.getDate()}`;
};

export function TicketCard({
  ticket,
  due = false,
  className = "",
}: {
  ticket: TicketFaceData;
  due?: boolean;
  className?: string;
}) {
  const s = TIER_STYLE[ticket.tier];
  const Icon = CATEGORY_ICON[ticket.category] ?? CATEGORY_ICON.other;
  const judgement = JUDGEMENTS[ticket.type];
  const decided = ticket.status === "bought" || ticket.status === "released";

  return (
    <article
      className={`relative flex aspect-[5/7] w-52 shrink-0 flex-col overflow-hidden p-3 ${s.card} ${
        ticket.status === "released" ? "opacity-55" : ""
      } ${className}`}
      aria-label={`寄物單 ${ticket.no ? `No.${ticket.no}` : ""} ${ticket.name}，${TIER_NAME[ticket.tier]}，${judgement.name}`}
    >
      {/* SSR：內框與四角飾紋 */}
      {ticket.tier === "SSR" && (
        <>
          <span aria-hidden className="pointer-events-none absolute inset-1.5 border border-[var(--gold)]/45" />
          {["top-1 left-1 border-t-2 border-l-2", "top-1 right-1 border-t-2 border-r-2", "bottom-1 left-1 border-b-2 border-l-2", "right-1 bottom-1 border-r-2 border-b-2"].map(
            (pos) => (
              <span key={pos} aria-hidden className={`pointer-events-none absolute size-3 border-[var(--gold)] ${pos}`} />
            ),
          )}
        </>
      )}

      {/* 頂列：編號 + 星等，下方是等級名稱 */}
      <header className="relative">
        <div className="flex items-center justify-between">
          <p className={`font-display text-[10px] tracking-[0.2em] ${s.muted}`}>
            No.{ticket.no ? String(ticket.no).padStart(3, "0") : "---"}
          </p>
          <p className={`text-[10px] tracking-[0.15em] ${s.label}`} aria-label={`${STARS[ticket.tier]} 星`}>
            {"★".repeat(STARS[ticket.tier])}
          </p>
        </div>
        <p className={`mt-1 font-display text-lg leading-tight font-semibold tracking-wide ${s.label}`}>
          {TIER_NAME[ticket.tier]}
        </p>
      </header>

      {/* 商品圖：照片或分類圖示 */}
      <div className={`relative mt-2 grid h-[38%] place-items-center overflow-hidden border ${s.iconBox}`}>
        {ticket.photo ? (
                    <>
            {/* 模糊底圖補滿留白，前景完整顯示商品 */}
            {/* eslint-disable-next-line @next/next/no-img-element -- 使用者上傳的 data URL */}
            <img src={ticket.photo} alt="" aria-hidden className={`absolute inset-0 size-full scale-125 object-cover opacity-40 blur-md ${s.photo}`} />
            {/* eslint-disable-next-line @next/next/no-img-element -- 使用者上傳的 data URL */}
            <img src={ticket.photo} alt="" className={`absolute inset-0 size-full object-contain p-1 ${s.photo}`} />
          </>
        ) : (
          <div className="flex flex-col items-center gap-1.5">
            <Icon className="size-11" />
            <span className={`text-[9px] tracking-[0.2em] ${s.muted}`}>{CATEGORIES[ticket.category]}</span>
          </div>
        )}
        {due && (
          <span className="absolute top-1.5 left-1.5 animate-pulse bg-accent px-2 py-0.5 font-display text-[10px] tracking-[0.2em] text-paper">
            到期
          </span>
        )}
        {/* R：紅色印章 */}
        {ticket.tier === "R" && (
          <span
            aria-hidden
            className="absolute right-1.5 bottom-1.5 grid size-10 rotate-[-14deg] place-items-center rounded-full border-2 border-accent bg-ink/70 font-display text-[8px] leading-tight tracking-wider text-accent"
          >
            寄物
            <br />
            OK
          </span>
        )}
        {decided && (
          <span className="absolute inset-0 grid place-items-center bg-black/35">
            <span className="rotate-[-12deg] border-2 border-paper px-2 py-0.5 font-display text-sm tracking-[0.2em] text-paper">
              {ticket.status === "bought" ? "已購買" : "已放手"}
            </span>
          </span>
        )}
      </div>

      {/* 名稱與價格 */}
      <div className="relative mt-2 min-w-0">
        <h3 className="line-clamp-2 text-xs leading-snug font-medium">{ticket.name}</h3>
        <p className="mt-0.5 font-display text-base">NT$ {nt.format(ticket.price)}</p>
      </div>

      {/* 底部：判定 + 雷達縮圖 */}
      <footer className={`relative mt-auto flex items-end justify-between gap-2 border-t pt-2 ${s.divider}`}>
        <div className="min-w-0">
          <p className={`truncate font-display text-[13px] tracking-wide ${ticket.tier === "SSR" ? "gold-text" : ""}`}>
            {judgement.name}
          </p>
          <p className={`mt-0.5 text-[9px] ${s.muted}`}>
            {shortDate(ticket.createdAt)} → {ticket.cooldownDays === 0 ? "即可決定" : shortDate(ticket.dueAt)}
          </p>
        </div>
        <RadarChart scores={ticket.scores} mini className={`w-12 shrink-0 [--ink:transparent] ${s.radar}`} />
      </footer>

    </article>
  );
}

/* 卡片背面（翻卡揭曉前） */
export function TicketBack({ className = "" }: { className?: string }) {
  return (
    <div
      className={`relative flex aspect-[5/7] w-52 flex-col items-center justify-center gap-3 overflow-hidden border border-line bg-ink-deep ${className}`}
    >
      <div
        aria-hidden
        className="absolute inset-0 opacity-30"
        style={{
          backgroundImage:
            "linear-gradient(var(--line) 1px, transparent 1px), linear-gradient(90deg, var(--line) 1px, transparent 1px)",
          backgroundSize: "26px 26px",
        }}
      />
      <span className="absolute inset-2 border border-line" aria-hidden />
      <p className="relative font-display text-3xl tracking-wide">C/L</p>
      <p className="relative font-display text-[10px] tracking-[0.35em] text-muted">寄物單 · TICKET</p>
      <p className="relative mt-2 font-display text-4xl text-muted">?</p>
    </div>
  );
}
