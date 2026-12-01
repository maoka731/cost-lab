"use client";

import Link from "next/link";
import { useState } from "react";
import { AppraisalDialog, recordFromAppraisal, type AppraisalRecord } from "@/components/appraisal-dialog";
import { CATEGORY_ICON } from "@/components/illustrations";
import { deleteAppraisal, useAppraisals, type Appraisal } from "@/lib/appraisals";
import { JUDGEMENTS, TIER_STARS } from "@/lib/wish";

const nt = new Intl.NumberFormat("zh-TW");
const dateFmt = new Intl.DateTimeFormat("zh-TW", { month: "numeric", day: "numeric" });
const PAGE = 6;

type Filter = "all" | "open" | "ticketed";
const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "全部" },
  { id: "open", label: "沒開寄物單" },
  { id: "ticketed", label: "已開寄物單" },
];

// 估價紀錄：每次估價都會留一筆，沒開寄物單的也能回頭看
export function AppraisalHistory() {
  const appraisals = useAppraisals();
  const [filter, setFilter] = useState<Filter>("all");
  const [limit, setLimit] = useState(PAGE);
  const [viewing, setViewing] = useState<AppraisalRecord | null>(null);

  if (appraisals === null) return null;

  const list = appraisals.filter((a) =>
    filter === "all" ? true : filter === "open" ? a.ticketId === null : a.ticketId !== null,
  );

  return (
    <section aria-labelledby="history-title" className="border border-line">
      <div className="flex flex-col gap-3 border-b border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <h2 id="history-title" className="font-display text-sm tracking-[0.25em] uppercase">
            估價紀錄 <span className="text-muted">· History</span>
          </h2>
          <p className="mt-1 text-[11px] text-muted">每次估價都會留一筆，沒開寄物單的分析也能回頭看。</p>
        </div>
        {appraisals.length > 0 && (
          <div role="group" aria-label="篩選估價紀錄" className="grid grid-cols-3 border border-line text-xs sm:w-auto">
            {FILTERS.map((f, i) => (
              <button
                key={f.id}
                type="button"
                aria-pressed={filter === f.id}
                onClick={() => {
                  setFilter(f.id);
                  setLimit(PAGE);
                }}
                className={`px-3 py-2 whitespace-nowrap transition-colors ${i > 0 ? "border-l border-line" : ""} ${
                  filter === f.id ? "bg-paper text-ink" : "hover:bg-paper/5"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {appraisals.length === 0 ? (
        <div className="flex flex-col items-start gap-3 px-5 py-6 text-xs text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>還沒有估價紀錄。到估價櫃檯估過一次價，分析結果就會留在這裡。</p>
          <Link href="/locker/check-in" className="border-b-2 border-accent pb-1 text-sm text-paper hover:text-accent">
            前往估價 →
          </Link>
        </div>
      ) : list.length === 0 ? (
        <p className="px-5 py-6 text-xs text-muted sm:px-6">這個分類目前沒有紀錄。</p>
      ) : (
        <>
          <ul className="divide-y divide-line-soft">
            {list.slice(0, limit).map((a) => (
              <HistoryRow key={a.id} appraisal={a} onView={() => setViewing(recordFromAppraisal(a))} />
            ))}
          </ul>
          {list.length > limit && (
            <button
              type="button"
              onClick={() => setLimit((n) => n + PAGE)}
              className="w-full border-t border-line py-3 text-xs text-muted transition-colors hover:bg-paper/5 hover:text-paper"
            >
              顯示更多（還有 {list.length - limit} 筆）
            </button>
          )}
        </>
      )}

      <AppraisalDialog record={viewing} onClose={() => setViewing(null)} />
    </section>
  );
}

function HistoryRow({ appraisal: a, onView }: { appraisal: Appraisal; onView: () => void }) {
  const [confirm, setConfirm] = useState(false);
  const meta = JUDGEMENTS[a.judgement.type];
  const stars = TIER_STARS[meta.tier];
  const Icon = CATEGORY_ICON[a.judgement.category];

  return (
    <li className="flex items-center gap-3 px-5 py-4 sm:gap-4 sm:px-6">
      <span className="grid size-11 shrink-0 place-items-center overflow-hidden border border-line-soft text-muted">
        {a.photo ? (
          // eslint-disable-next-line @next/next/no-img-element -- 使用者上傳的 data URL
          <img src={a.photo} alt="" className="size-full object-contain" />
        ) : (
          <Icon className="size-5" />
        )}
      </span>

      <button type="button" onClick={onView} className="group min-w-0 flex-1 text-left">
        <span className="flex items-baseline gap-2">
          <span className="truncate text-sm font-medium group-hover:underline group-hover:underline-offset-4">{a.name}</span>
          <span className="shrink-0 font-display text-xs text-muted">NT$ {nt.format(a.price)}</span>
        </span>
        <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted">
          <span>{dateFmt.format(new Date(a.createdAt))}</span>
          <span className="text-paper/85">{meta.name}</span>
          <span aria-label={`CP 值 ${stars} 分`} className={meta.tier === "SSR" ? "text-[var(--gold-light)]" : "text-paper/85"}>
            {"★".repeat(stars)}
            <span className="text-paper/20">{"★".repeat(5 - stars)}</span>
          </span>
          {a.ticketId ? (
            <span className="border border-line-soft px-1.5">已開寄物單</span>
          ) : (
            <span className="border border-dashed border-line px-1.5">沒開寄物單</span>
          )}
        </span>
      </button>

      <div className="flex shrink-0 items-center gap-3 text-xs">
        <button type="button" onClick={onView} className="hidden border border-line px-3 py-1.5 transition-colors hover:border-paper sm:block">
          查看分析
        </button>
        <button
          type="button"
          onClick={() => (confirm ? deleteAppraisal(a.id) : setConfirm(true))}
          onBlur={() => setConfirm(false)}
          aria-label={confirm ? `確定刪除「${a.name}」的估價紀錄` : `刪除「${a.name}」的估價紀錄`}
          className={`transition-colors hover:text-paper ${confirm ? "text-accent" : "text-muted"}`}
        >
          {confirm ? "確定刪除？" : "刪除"}
        </button>
      </div>
    </li>
  );
}
