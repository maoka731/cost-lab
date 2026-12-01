"use client";

import Link from "next/link";
import { useState } from "react";
import { AppraisalDialog, recordFromTicket, type AppraisalRecord } from "@/components/appraisal-dialog";
import { DESIRE_META, MonthlyBars, SPEND_META } from "@/components/charts";
import { IconBag } from "@/components/illustrations";
import { TicketCard } from "@/components/ticket-card";
import {
  archiveTicket,
  decideTicket,
  isDue,
  monthKey,
  recentMonths,
  spendKind,
  statsByMonth,
  useTickets,
  type Ticket,
} from "@/lib/tickets";

const nt = new Intl.NumberFormat("zh-TW");
const COFFEE = 60;

// 頁面上的「我的寄物櫃」：消費 dashboard + 寄物單
export function MyLocker({ budget }: { budget: number | null }) {
  const tickets = useTickets();
  // 讀取中（含伺服器端渲染）先不顯示，避免閃出空狀態，也讓「現在時間」只在瀏覽器計算
  if (tickets === null) return null;
  return <LockerContent tickets={tickets} budget={budget} />;
}

function LockerContent({ tickets, budget }: { tickets: Ticket[]; budget: number | null }) {
  const [now] = useState(() => Date.now());
  const thisMonth = monthKey(new Date(now).toISOString());
  const [month, setMonth] = useState(thisMonth);
  const [viewing, setViewing] = useState<AppraisalRecord | null>(null);

  if (tickets.length === 0) {
    return (
      <section aria-labelledby="my-locker-title" className="border border-line">
        <LockerHeader />
        <div className="flex items-center gap-4 px-5 py-6 sm:px-6">
          <span className="grid size-11 shrink-0 place-items-center border border-dashed border-line text-muted">
            <IconBag className="size-5" />
          </span>
          <p className="text-xs leading-relaxed text-muted">
            你的寄物櫃還是空的。完成一次判定後，就能把想買的東西寄放在這裡；買了或放手之後，這裡會幫你統計每個月的消費。
          </p>
        </div>
      </section>
    );
  }

  const months = recentMonths(thisMonth, 6);
  const trend = statsByMonth(tickets, months);
  const current = statsByMonth(tickets, [month])[0];
  const spent = current.wise.amount + current.impulse.amount;
  const impulseShare = spent > 0 ? current.impulse.amount / spent : 0;

  const visible = tickets.filter((t) => !t.archived);
  const holding = visible.filter((t) => t.status === "holding");
  const due = holding.filter((t) => isDue(t, now));
  const rank = (t: Ticket) => (isDue(t, now) ? 0 : t.status === "holding" ? 1 : 2);
  const sorted = [...visible].sort((a, b) => rank(a) - rank(b));

  const shiftMonth = (delta: number) => {
    const [y, m] = month.split("-").map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    if (key <= thisMonth) setMonth(key);
  };
  const [yy, mm] = month.split("-").map(Number);

  return (
    <section aria-labelledby="my-locker-title" className="border border-line">
      <LockerHeader>
        <div className="flex items-center gap-1">
          <MonthButton label="上個月" onClick={() => shiftMonth(-1)}>
            ‹
          </MonthButton>
          <p className="min-w-28 text-center font-display text-sm tracking-[0.15em]" aria-live="polite">
            {yy} 年 {mm} 月
          </p>
          <MonthButton label="下個月" onClick={() => shiftMonth(1)} disabled={month >= thisMonth}>
            ›
          </MonthButton>
        </div>
      </LockerHeader>

      {/* 本月欲望金額 + 欲望的三種去向 */}
      <div className="grid border-b border-line lg:grid-cols-[1.4fr_3fr]">
        <div className="relative overflow-hidden border-b border-line p-6 lg:border-r lg:border-b-0">
          <p className="flex items-center gap-2 text-xs text-muted">
            <span aria-hidden className={`size-2.5 rounded-[2px] ${DESIRE_META.swatch}`} />
            本月欲望金額
          </p>
          <p className="mt-3 font-display text-5xl font-medium whitespace-nowrap sm:text-6xl lg:text-5xl xl:text-6xl">NT$ {nt.format(current.desire.amount)}</p>
          <p className="mt-3 text-xs leading-relaxed text-muted">
            {current.desire.count > 0
              ? `寄物 ${current.desire.count} 件、冷靜中 ${current.cooling.count} 件`
              : "這個月還沒有寄放任何東西。"}
          </p>
          <span aria-hidden className="pointer-events-none absolute top-3 right-5 font-display text-6xl leading-none tracking-wider text-paper/[0.05] sm:text-7xl">
            WANT
          </span>
        </div>

        <div className="flex flex-col">
          <p className="px-6 pt-5 text-xs tracking-[0.1em] text-muted">欲望的去向 · 省下來，或變成實際花費</p>
          <div className="grid flex-1 sm:grid-cols-3">
            <Kpi
              kind="blocked"
              stat={current.blocked}
              note={
                current.blocked.count > 0
                  ? `${current.blocked.count} 件 · 約 ${nt.format(Math.floor(current.blocked.amount / COFFEE))} 杯咖啡`
                  : "還沒有放手的東西"
              }
            />
            <Kpi kind="wise" stat={current.wise} note={`${current.wise.count} 件 · 建議買，也真的買了`} />
            <Kpi kind="impulse" stat={current.impulse} note={`${current.impulse.count} 件 · 一時心動還是買了`} last />
          </div>
        </div>
      </div>

      {/* 趨勢 + 本月結構 */}
      <div className="grid border-b border-line lg:grid-cols-[1.7fr_1fr]">
        <div className="border-b border-line p-6 lg:border-r lg:border-b-0">
          <p className="text-xs text-muted">近 6 個月 · 點長條可切換月份</p>
          <div className="mt-4">
            <MonthlyBars data={trend} selected={month} onSelect={setMonth} />
          </div>
        </div>
        <div className="flex flex-col gap-6 p-6">
          <div>
            <p className="text-xs text-muted">本月花費中的衝動比例</p>
            <p className="mt-2 font-display text-4xl">{spent > 0 ? `${Math.round(impulseShare * 100)}%` : "—"}</p>
            <div className="mt-3 flex h-2 gap-[2px]" aria-hidden>
              {spent > 0 ? (
                <>
                  {current.wise.amount > 0 && <div className="rounded-l-[2px] bg-paper" style={{ flexGrow: current.wise.amount }} />}
                  {current.impulse.amount > 0 && <div className="rounded-r-[2px] bg-accent" style={{ flexGrow: current.impulse.amount }} />}
                </>
              ) : (
                <div className="flex-1 bg-line" />
              )}
            </div>
            <p className="mt-2 text-xs text-muted">
              {spent > 0 ? `本月共花 NT$ ${nt.format(spent)}` : "這個月還沒有購買紀錄"}
            </p>
          </div>

          <div className="border-t border-line pt-5">
            <p className="text-xs text-muted">零用錢使用</p>
            {budget ? (
              <>
                <p className="mt-2 font-display text-2xl">
                  NT$ {nt.format(spent)} <span className="text-sm text-muted">/ {nt.format(budget)}</span>
                </p>
                <div className="relative mt-3 h-2 bg-line" aria-hidden>
                  <div className={`h-full ${spent > budget ? "bg-accent" : "bg-paper"}`} style={{ width: `${Math.min(100, (spent / budget) * 100)}%` }} />
                </div>
                <p className="mt-2 text-xs text-muted">
                  {spent > budget ? `超支 NT$ ${nt.format(spent - budget)}` : `還剩 NT$ ${nt.format(budget - spent)}`}
                </p>
              </>
            ) : (
              <p className="mt-2 text-xs leading-relaxed text-muted">
                在
                <Link href="/locker/check-in#counter" className="mx-1 text-paper underline underline-offset-4">
                  櫃台
                </Link>
                設定每月規劃零用錢，就能看到用了多少。
              </p>
            )}
          </div>

          <Persona tickets={tickets} />
        </div>
      </div>

      {/* 寄物單 */}
      <div className="flex flex-wrap items-baseline justify-between gap-2 px-5 pt-6 sm:px-6">
        <div>
          <p className="font-display text-sm tracking-[0.2em]">櫃子裡的寄物單</p>
          <p className="mt-1 text-[11px] text-muted">點卡片可以看當時的估價分析結果</p>
        </div>
        <p className="text-xs text-muted">
          寄放中 {holding.length} 件
          {due.length > 0 && <span className="text-accent"> · {due.length} 件到期了</span>}
        </p>
      </div>
      {sorted.length === 0 ? (
        <p className="px-5 py-8 text-xs text-muted sm:px-6">櫃子目前是空的，所有寄物單都已經移出，統計仍會保留。</p>
      ) : (
        <ul className="flex snap-x scroll-px-5 gap-6 overflow-x-auto px-5 py-6 sm:scroll-px-6 sm:px-6" aria-label="寄物單列表">
          {sorted.map((t) => (
            <li key={t.id} className="snap-start">
              <button
                type="button"
                onClick={() => setViewing(recordFromTicket(t))}
                aria-label={`查看「${t.name}」的估價分析結果`}
                className="group relative block text-left transition-transform hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-paper"
              >
                <TicketCard ticket={t} due={isDue(t, now)} />
                <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-ink/90 py-1.5 text-center text-[11px] tracking-[0.15em] opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                  查看估價分析 →
                </span>
              </button>
              <TicketActions ticket={t} now={now} />
            </li>
          ))}
        </ul>
      )}

      <AppraisalDialog record={viewing} onClose={() => setViewing(null)} />
    </section>
  );
}

function LockerHeader({ children }: { children?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3 border-b border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
      <h2 id="my-locker-title" className="font-display text-sm tracking-[0.25em] uppercase">
        消費統計 <span className="text-muted">· Dashboard</span>
      </h2>
      {children}
    </div>
  );
}

function MonthButton({
  label,
  onClick,
  disabled = false,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className="grid size-8 place-items-center border border-line text-lg leading-none transition-colors hover:border-paper disabled:opacity-30"
    >
      {children}
    </button>
  );
}

function Kpi({
  kind,
  stat,
  note,
  last = false,
}: {
  kind: "blocked" | "wise" | "impulse";
  stat: { amount: number; count: number };
  note: string;
  last?: boolean;
}) {
  return (
    <div className={`px-6 pt-4 pb-6 ${last ? "" : "border-b border-line-soft sm:border-r sm:border-b-0"}`}>
      <p className="flex items-center gap-2 text-xs text-muted">
        <span aria-hidden className={`size-2.5 rounded-[2px] ${SPEND_META[kind].swatch}`} />
        {SPEND_META[kind].label}
      </p>
      <p className="mt-3 font-display text-3xl">NT$ {nt.format(stat.amount)}</p>
      <p className="mt-2 text-xs leading-relaxed text-muted">{note}</p>
    </div>
  );
}

/* 依所有已決定的寄物單，判斷消費性格 */
function Persona({ tickets }: { tickets: Ticket[] }) {
  let wise = 0;
  let impulse = 0;
  let blocked = 0;
  let decided = 0;
  for (const t of tickets) {
    const k = spendKind(t);
    if (!k) continue;
    decided++;
    if (k === "wise") wise += t.price;
    if (k === "impulse") impulse += t.price;
    if (k === "blocked") blocked++;
  }
  const share = wise + impulse > 0 ? impulse / (wise + impulse) : null;
  const persona =
    decided === 0
      ? { name: "還在觀察中", desc: "買了或放手幾件東西之後，就能看出你的消費性格。" }
      : share === null
        ? { name: "意志堅定型", desc: "到目前為止，你寄放的東西都放手了。" }
        : share < 0.25
          ? { name: "精打細算型", desc: "大部分的錢都花在刀口上。" }
          : share < 0.5
            ? { name: "偶爾放縱型", desc: "大多理性，偶爾會被可愛的東西收買。" }
            : { name: "衝動型消費者", desc: "一半以上的花費是衝動消費，多用用冷靜期吧。" };

  return (
    <div className="border-t border-line pt-5">
      <p className="text-xs text-muted">你的消費性格（累計）</p>
      <p className="mt-2 font-display text-xl tracking-[0.1em]">{persona.name}</p>
      <p className="mt-1 text-xs leading-relaxed text-muted">{persona.desc}</p>
      {decided > 0 && (
        <p className="mt-2 text-xs text-muted">
          放手率 <span className="font-display text-sm text-paper">{Math.round((blocked / decided) * 100)}%</span>（{blocked} / {decided} 件）
        </p>
      )}
    </div>
  );
}

function TicketActions({ ticket, now }: { ticket: Ticket; now: number }) {
  const [confirmArchive, setConfirmArchive] = useState(false);

  if (ticket.status !== "holding") {
    return (
      <div className="mt-3 flex w-52 justify-between text-[11px] text-muted">
        <span>{ticket.status === "bought" ? "已購買" : "已放手"}</span>
        <button
          type="button"
          onClick={() => (confirmArchive ? archiveTicket(ticket) : setConfirmArchive(true))}
          onBlur={() => setConfirmArchive(false)}
          className={`hover:text-paper ${confirmArchive ? "text-accent" : ""}`}
        >
          {confirmArchive ? "確定移出？統計會保留" : "移出櫃子"}
        </button>
      </div>
    );
  }

  const daysLeft = Math.ceil((new Date(ticket.dueAt).getTime() - now) / 86_400_000);
  return (
    <div className="mt-3 w-52">
      <p className="text-[11px] text-muted">{daysLeft <= 0 ? "開封日到了，決定吧：" : `距離開封還有 ${daysLeft} 天`}</p>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => decideTicket(ticket, "bought")}
          className="border border-line py-1.5 text-xs transition-colors hover:border-paper"
        >
          買了
        </button>
        <button
          type="button"
          onClick={() => decideTicket(ticket, "released")}
          className="border border-line py-1.5 text-xs transition-colors hover:border-paper"
        >
          放手
        </button>
      </div>
    </div>
  );
}
