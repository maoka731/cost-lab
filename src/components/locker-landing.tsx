"use client";

import Link from "next/link";
import { useState } from "react";
import { DIM_ICON, IconBag, IconKey, LockerWall } from "@/components/illustrations";
import { LockerFaq } from "@/components/locker-faq";
import { RingBadge } from "@/components/ring-badge";
import { Reveal } from "@/components/scroll-fx";
import { TicketCard } from "@/components/ticket-card";
import { isDue, monthKey, statsByMonth, useTickets, type Ticket } from "@/lib/tickets";
import { DIM_LABEL, DIM_ORDER } from "@/lib/wish";

const nt = new Intl.NumberFormat("zh-TW");

const STEPS = [
  { no: "01", title: "估價", desc: "到估價櫃檯寫下想買的東西、價格和兩三句理由。" },
  { no: "02", title: "對話", desc: "櫃台問你幾個問題，照直覺回答就好。" },
  { no: "03", title: "估價結果", desc: "四個面向的分數、CP 值、建議與冷靜期。" },
  { no: "04", title: "開寄物單", desc: "決定要不要寄放，冷靜期到了再決定買或放手。" },
];

export function LockerLanding() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 sm:px-8">
      {/* ── 主視覺 ── */}
      <section className="grid items-center gap-12 py-14 sm:py-20 lg:grid-cols-[1.15fr_1fr]">
        <div>
          <p className="font-display text-xs tracking-[0.3em] text-muted uppercase">Desire Locker</p>
          <h1 className="dash mt-4 font-display text-5xl leading-tight font-medium tracking-wide sm:text-6xl">
            欲望寄物所
            <span className="mt-2 block text-2xl tracking-[0.08em] text-paper/85 uppercase sm:text-4xl">
              Leave it here. Decide later.
            </span>
          </h1>
          <p className="mt-6 max-w-xl text-sm leading-7 text-muted">
            想買什麼，先來幫欲望估個價。寫下商品、價格和理由，櫃台會跟你聊幾句，從四個面向估出它值不值得；想冷靜一下的，就開一張寄物單寄放在這裡。
          </p>

          <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link
              href="/locker/check-in"
              className="group inline-flex items-center justify-center gap-3 bg-paper px-8 py-4 font-display text-base tracking-[0.2em] text-ink transition-colors hover:bg-accent hover:text-paper"
            >
              前往估價
              <span aria-hidden className="transition-transform group-hover:translate-x-1">
                →
              </span>
            </Link>
            <Link
              href="/locker/my"
              className="inline-flex items-center justify-center gap-3 border border-paper px-6 py-4 font-display text-sm tracking-[0.2em] transition-colors hover:bg-paper/10"
            >
              查看我的寄物櫃
              <HoldingBadge />
            </Link>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-xs sm:max-w-sm lg:max-w-md">
          <LockerWall className="block w-full text-paper" />
          {/* 冷靜 24 小時的旋轉章，壓在寄物櫃左下角 */}
          <div className="absolute bottom-[6%] -left-3 w-24 rounded-full bg-ink ring-8 ring-ink sm:-left-12 sm:w-36">
            <RingBadge text="Think twice · Buy once · " spin className="w-full">
              <div>
                <p className="font-display text-[7px] tracking-[0.25em] text-muted uppercase sm:text-[9px]">Cool down</p>
                <p className="font-display text-xl font-medium sm:text-3xl">24H</p>
                <span aria-hidden className="mx-auto mt-1 block h-0.5 w-4 bg-paper sm:mt-1.5" />
              </div>
            </RingBadge>
          </div>
        </div>
      </section>

      {/* ── 流程 ── */}
      <section aria-labelledby="steps-title" className="border-y border-line-soft">
        <h2 id="steps-title" className="sr-only">
          使用流程
        </h2>
        <ol className="grid grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, i) => (
            <li
              key={step.no}
              className={`border-line-soft px-4 py-7 sm:px-7 sm:py-9 ${i < 2 ? "border-b lg:border-b-0" : ""} ${
                i % 2 === 0 ? "border-r" : ""
              } ${i === 1 ? "lg:border-r" : ""}`}
            >
              <Reveal delay={i * 100}>
                <p className="font-display text-xs tracking-[0.3em] text-accent">STEP {step.no}</p>
                <p className="mt-3 font-display text-xl font-medium tracking-[0.1em] sm:text-2xl">{step.title}</p>
                <p className="mt-2 text-sm leading-6 text-muted">{step.desc}</p>
              </Reveal>
            </li>
          ))}
        </ol>
      </section>

      {/* ── 四個面向 ── */}
      <section aria-labelledby="dims-title" className="py-20 sm:py-28">
        <Reveal className="text-center">
          <p className="font-display text-xs tracking-[0.3em] text-muted uppercase">How we judge</p>
          <h2 id="dims-title" className="mt-3 font-display text-3xl font-medium tracking-wide sm:text-5xl">
            估價櫃檯會從四個面向分析
          </h2>
        </Reveal>
        <ul className="mt-12 grid border-y border-line-soft sm:grid-cols-2 lg:grid-cols-4">
          {DIM_ORDER.map((d, i) => {
            const Icon = DIM_ICON[d];
            return (
              <li
                key={d}
                className={`border-line-soft ${i < 3 ? "border-b" : ""} ${i >= 2 ? "sm:border-b-0" : ""} ${
                  i % 2 === 0 ? "sm:border-r" : ""
                } ${i === 1 ? "lg:border-r" : ""} lg:border-b-0`}
              >
                <Reveal delay={i * 120} className="flex items-center gap-5 px-6 py-8 sm:flex-col sm:text-center">
                  <span className="grid size-14 shrink-0 place-items-center rounded-full bg-paper/[0.06] sm:size-16">
                    <Icon className="size-6 sm:size-7" />
                  </span>
                  <div>
                    <p className="font-display text-xl font-medium tracking-wide">{DIM_LABEL[d].zh}</p>
                    <p className="mt-0.5 font-display text-[10px] tracking-[0.3em] text-muted">{DIM_LABEL[d].en}</p>
                    <p className="mt-2 text-sm leading-6 text-muted">{DIM_LABEL[d].desc}</p>
                  </div>
                </Reveal>
              </li>
            );
          })}
        </ul>
      </section>

      {/* ── 我的寄物櫃預覽 ── */}
      <LockerPreview />

      {/* ── 常見問題 ── */}
      <LockerFaq />

      {/* ── 結尾 CTA ── */}
      <section className="mt-20 border border-paper px-6 py-16 text-center sm:py-20">
        <Reveal>
          <p className="font-display text-xs tracking-[0.3em] text-muted uppercase">Want something?</p>
          <h2 className="mt-3 font-display text-3xl font-medium tracking-wide sm:text-4xl">想買什麼？先來估個價吧。</h2>
          <p className="mx-auto mt-4 max-w-md text-sm leading-7 text-muted">
            花一分鐘跟估價櫃檯聊聊，看看這個欲望值多少。想冷靜的就開寄物單寄放，被你放手的每一筆，都會記在寄物櫃裡。
          </p>
          <Link
            href="/locker/check-in"
            className="mt-8 inline-flex items-center gap-3 bg-paper px-8 py-4 font-display text-base tracking-[0.2em] text-ink transition-colors hover:bg-accent hover:text-paper"
          >
            前往估價 <span aria-hidden>→</span>
          </Link>
        </Reveal>
      </section>
    </div>
  );
}

/* 「查看我的寄物櫃」按鈕上的寄放件數 */
function HoldingBadge() {
  const tickets = useTickets();
  if (!tickets) return null;
  const n = tickets.filter((t) => t.status === "holding" && !t.archived).length;
  if (n === 0) return null;
  return <span className="bg-accent px-1.5 py-0.5 text-[11px] leading-none text-paper">{n}</span>;
}

/* 目前寄放中的東西 + 本月阻止金額 */
function LockerPreview() {
  const tickets = useTickets();
  if (tickets === null) return null;
  return <PreviewContent tickets={tickets} />;
}

function PreviewContent({ tickets }: { tickets: Ticket[] }) {
  const [now] = useState(() => Date.now());
  const holding = tickets.filter((t) => t.status === "holding" && !t.archived);
  const due = holding.filter((t) => isDue(t, now));
  const month = statsByMonth(tickets, [monthKey(new Date(now).toISOString())])[0];
  const preview = [...holding].sort((a, b) => Number(isDue(b, now)) - Number(isDue(a, now))).slice(0, 3);

  return (
    <section aria-labelledby="preview-title" className="border border-line">
      <div className="flex flex-col gap-3 border-b border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <h2 id="preview-title" className="font-display text-sm tracking-[0.25em] uppercase">
          我的寄物櫃 <span className="text-muted">· Now holding</span>
        </h2>
        <Link href="/locker/my" className="text-xs underline-offset-4 hover:underline">
          查看全部與每月統計 →
        </Link>
      </div>

      {tickets.length === 0 ? (
        <div className="flex flex-col items-start gap-4 px-5 py-8 sm:flex-row sm:items-center sm:px-6">
          <span className="grid size-11 shrink-0 place-items-center border border-dashed border-line text-muted">
            <IconBag className="size-5" />
          </span>
          <p className="flex-1 text-xs leading-relaxed text-muted">你的寄物櫃還是空的。寄放第一件想買的東西，冷靜一下再決定。</p>
          <Link href="/locker/check-in" className="border-b-2 border-accent pb-1 text-sm hover:text-accent">
            寄放第一件 →
          </Link>
        </div>
      ) : (
        <div className="grid lg:grid-cols-[260px_1fr]">
          <dl className="grid grid-cols-3 border-b border-line lg:grid-cols-1 lg:border-r lg:border-b-0">
            <PreviewStat label="寄放中" value={`${holding.length} 件`} />
            <PreviewStat label="到期待決定" value={`${due.length} 件`} highlight={due.length > 0} />
            <PreviewStat label="本月阻止衝動" value={`NT$ ${nt.format(month.blocked.amount)}`} last />
          </dl>
          {preview.length === 0 ? (
            <div className="flex items-center gap-4 px-6 py-8 text-xs text-muted">
              <IconKey className="size-5 shrink-0" />
              目前沒有寄放中的東西，所有寄物單都決定好了。
            </div>
          ) : (
            <ul className="flex snap-x scroll-px-5 gap-6 overflow-x-auto px-5 py-6 sm:scroll-px-6 sm:px-6">
              {preview.map((t) => (
                <li key={t.id} className="snap-start">
                  <Link href="/locker/my" aria-label={`查看寄物單 ${t.name}`} className="block transition-transform hover:-translate-y-1">
                    <TicketCard ticket={t} due={isDue(t, now)} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}

function PreviewStat({
  label,
  value,
  highlight = false,
  last = false,
}: {
  label: string;
  value: string;
  highlight?: boolean;
  last?: boolean;
}) {
  return (
    <div className={`px-3 py-5 sm:px-6 ${last ? "" : "border-r border-line lg:border-r-0 lg:border-b"}`}>
      <dt className="text-[11px] text-muted">{label}</dt>
      <dd className={`mt-1 font-display text-base whitespace-nowrap sm:text-2xl ${highlight ? "text-accent" : ""}`}>{value}</dd>
    </div>
  );
}
