"use client";

import { useState } from "react";
import { IconBag } from "@/components/illustrations";
import { TicketCard } from "@/components/ticket-card";
import { decideTicket, deleteTicket, isDue, useTickets, type Ticket } from "@/lib/tickets";

const nt = new Intl.NumberFormat("zh-TW");

// 頁面最上方的「我的寄物櫃」：已寄放的寄物單 + 簡單統計
export function MyLocker() {
  const tickets = useTickets();
  // 讀取中（含伺服器端渲染）先不顯示，避免閃出空狀態，也讓「現在時間」只在瀏覽器計算
  if (tickets === null) return null;
  return <LockerContent tickets={tickets} />;
}

function LockerContent({ tickets }: { tickets: Ticket[] }) {
  const [now] = useState(() => Date.now());

  const holding = tickets.filter((t) => t.status === "holding");
  const due = holding.filter((t) => isDue(t, now));
  const released = tickets.filter((t) => t.status === "released");
  const bought = tickets.filter((t) => t.status === "bought");
  const saved = released.reduce((sum, t) => sum + t.price, 0);

  const rank = (t: Ticket) => (isDue(t, now) ? 0 : t.status === "holding" ? 1 : 2);
  const sorted = [...tickets].sort((a, b) => rank(a) - rank(b));

  return (
    <section aria-labelledby="my-locker-title" className="mt-8 border border-line">
      <div className="flex flex-col gap-4 border-b border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <h2 id="my-locker-title" className="font-display text-sm tracking-[0.25em] uppercase">
          我的寄物櫃 <span className="text-muted">· My locker</span>
        </h2>
        {tickets.length > 0 && (
          <dl className="grid grid-cols-4 gap-4 text-center sm:flex sm:gap-8 sm:text-left">
            <Stat label="寄放中" value={holding.length} />
            <Stat label="到期" value={due.length} highlight={due.length > 0} />
            <Stat label="已放手" value={released.length} />
            <Stat label="已購買" value={bought.length} />
          </dl>
        )}
      </div>

      {tickets.length === 0 ? (
        <div className="flex items-center gap-4 px-5 py-6 sm:px-6">
          <span className="grid size-11 shrink-0 place-items-center border border-dashed border-line text-muted">
            <IconBag className="size-5" />
          </span>
          <p className="text-xs leading-relaxed text-muted">
            你的寄物櫃還是空的。完成一次判定後，就能把想買的東西寄放在這裡，冷靜期到了再回來決定。
          </p>
        </div>
      ) : (
        <>
          {saved > 0 && (
            <p className="border-b border-line px-5 py-3 text-xs text-muted sm:px-6">
              靠冷靜期放手，已經省下 <span className="font-display text-base text-paper">NT$ {nt.format(saved)}</span>
            </p>
          )}
          <ul className="flex snap-x gap-6 overflow-x-auto px-5 py-8 sm:px-6" aria-label="寄物單列表">
            {sorted.map((t) => (
              <li key={t.id} className="snap-start">
                <TicketCard ticket={t} due={isDue(t, now)} />
                <TicketActions ticket={t} now={now} />
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

function Stat({ label, value, highlight = false }: { label: string; value: number; highlight?: boolean }) {
  return (
    <div className="flex flex-col-reverse sm:flex-row sm:items-baseline sm:gap-2">
      <dt className="text-[11px] text-muted">{label}</dt>
      <dd className={`font-display text-xl leading-none ${highlight ? "text-accent" : ""}`}>{value}</dd>
    </div>
  );
}

function TicketActions({ ticket, now }: { ticket: Ticket; now: number }) {
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (ticket.status !== "holding") {
    return (
      <div className="mt-3 flex w-52 justify-between text-[11px] text-muted">
        <span>{ticket.status === "bought" ? "已購買" : "已放手"}</span>
        <button
          type="button"
          onClick={() => (confirmDelete ? deleteTicket(ticket.id) : setConfirmDelete(true))}
          onBlur={() => setConfirmDelete(false)}
          className={`hover:text-paper ${confirmDelete ? "text-accent" : ""}`}
        >
          {confirmDelete ? "確定刪除？" : "刪除"}
        </button>
      </div>
    );
  }

  const daysLeft = Math.ceil((new Date(ticket.dueAt).getTime() - now) / 86_400_000);
  return (
    <div className="mt-3 w-52">
      <p className="text-[11px] text-muted">{daysLeft <= 0 ? "冷靜期結束，決定吧：" : `冷靜期還剩 ${daysLeft} 天`}</p>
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
