"use client";

import { useEffect, useRef } from "react";
import { DimBars, RadarChart } from "@/components/charts";
import { ComparisonView } from "@/components/comparison-view";
import { CpScore } from "@/components/cp-score";
import { DIM_ICON } from "@/components/illustrations";
import type { Appraisal } from "@/lib/appraisals";
import type { Ticket } from "@/lib/tickets";
import {
  ADVICE_LABEL,
  DIM_LABEL,
  JUDGEMENTS,
  type Advice,
  type DimScores,
  type Judgement,
  type JudgementType,
} from "@/lib/wish";

const nt = new Intl.NumberFormat("zh-TW");
const dateFmt = new Intl.DateTimeFormat("zh-TW", { year: "numeric", month: "numeric", day: "numeric" });

/** 建議標籤：建議買 = 白色實心、寄放觀察 = 空心、建議放手 = 紅色 */
export const ADVICE_TAG: Record<Advice, string> = {
  buy: "border-paper bg-paper text-ink",
  hold: "border-paper text-paper",
  let_go: "border-accent bg-accent text-paper",
};

/** 回顧用的估價資料：來自估價紀錄，或寄物單（舊版寄物單沒有完整分析） */
export interface AppraisalRecord {
  name: string;
  price: number;
  createdAt: string;
  photo: string | null;
  type: JudgementType;
  scores: DimScores;
  headline: string;
  cooldownDays: number;
  reason: string | null;
  judgement: Judgement | null;
}

export function recordFromTicket(t: Ticket): AppraisalRecord {
  return {
    name: t.name,
    price: t.price,
    createdAt: t.createdAt,
    photo: t.photo,
    type: t.type,
    scores: t.scores,
    headline: t.headline,
    cooldownDays: t.cooldownDays,
    reason: t.analysis?.reason ?? null,
    judgement: t.analysis?.judgement ?? null,
  };
}

export function recordFromAppraisal(a: Appraisal): AppraisalRecord {
  return {
    name: a.name,
    price: a.price,
    createdAt: a.createdAt,
    photo: a.photo,
    type: a.judgement.type,
    scores: a.judgement.scores,
    headline: a.judgement.headline,
    cooldownDays: a.judgement.cooldown_days,
    reason: a.reason,
    judgement: a.judgement,
  };
}

// 在寄物櫃裡回顧當時的估價分析結果
export function AppraisalDialog({ record, onClose }: { record: AppraisalRecord | null; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const open = record !== null;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      aria-labelledby="appraisal-title"
      className="m-auto max-h-[100dvh] w-full max-w-3xl overflow-y-auto border border-line bg-ink p-0 text-paper outline-none backdrop:bg-black/75 sm:max-h-[90dvh]"
    >
      {record && <AppraisalBody record={record} onClose={onClose} />}
    </dialog>
  );
}

function AppraisalBody({ record, onClose }: { record: AppraisalRecord; onClose: () => void }) {
  const meta = JUDGEMENTS[record.type];
  const j = record.judgement;

  return (
    <article>
      {/* 標題列 */}
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-ink/95 backdrop-blur">
        <p className="px-5 font-display text-xs tracking-[0.25em] text-muted uppercase sm:px-8">
          估價分析結果 · {dateFmt.format(new Date(record.createdAt))}
        </p>
        <button
          type="button"
          onClick={onClose}
          aria-label="關閉估價分析結果"
          className="grid size-12 place-items-center border-l border-line text-xl transition-colors hover:bg-paper/5"
        >
          ×
        </button>
      </header>

      {/* 商品 + 判定 */}
      <div className="flex flex-wrap items-start gap-5 border-b border-line px-5 py-6 sm:px-8 sm:py-8">
        {record.photo && (
          // eslint-disable-next-line @next/next/no-img-element -- 使用者上傳的 data URL
          <img src={record.photo} alt="" className="size-20 shrink-0 border border-line object-contain" />
        )}
        <div className="min-w-0 flex-1">
          <p className="text-sm text-muted">
            {record.name} · NT$ {nt.format(record.price)}
          </p>
          <h2 id="appraisal-title" className="mt-1 font-display text-3xl font-medium tracking-wide sm:text-4xl">
            {meta.name}
          </h2>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <span className={`border px-3 py-1 font-display text-xs tracking-[0.2em] ${ADVICE_TAG[meta.advice]}`}>
              {ADVICE_LABEL[meta.advice]}
            </span>
            <span className="text-xs text-muted">冷靜期 {record.cooldownDays} 天</span>
          </div>
          {record.headline && <p className="mt-4 text-sm leading-7">{record.headline}</p>}
        </div>
        <CpScore tier={meta.tier} className="ml-auto" />
      </div>

      {/* 分數：雷達圖 + 四個面向 */}
      <div className="grid items-center gap-6 border-b border-line px-5 py-6 sm:grid-cols-[13rem_1fr] sm:gap-8 sm:px-8">
        <div>
          <p className="font-display text-[11px] tracking-[0.3em] text-muted uppercase">Score</p>
          <RadarChart scores={record.scores} className="mx-auto mt-2 w-full max-w-52" />
        </div>
        <DimBars scores={record.scores} />
      </div>

      <div>
        {/* 分析內容 */}
        <div className="divide-y divide-line-soft">
          {!j && (
            <Section title="分析內容">
              <p className="text-sm leading-7 text-muted">這張寄物單建立於保存估價分析之前，只留下了分數和判定。</p>
            </Section>
          )}
          {record.reason && (
            <Section title="你當時寫的理由">
              <p className="text-sm leading-7 text-paper/85">「{record.reason}」</p>
            </Section>
          )}
          {j && (
            <Section title="為什麼這樣判定">
              <p className="text-sm leading-7">{j.analysis}</p>
            </Section>
          )}
          {j?.comparison && (
            <Section title="商品比一比">
              <ComparisonView comparison={j.comparison} />
            </Section>
          )}
          {j && j.signals.length > 0 && (
            <Section title="對話中的線索">
              <ul className="space-y-4">
                {j.signals.map((s, i) => {
                  const Icon = DIM_ICON[s.dim];
                  return (
                    <li key={i} className="flex gap-3 text-sm leading-6">
                      <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full border border-line">
                        <Icon className="size-3.5" />
                      </span>
                      <span>
                        <span className="block font-display text-[10px] tracking-[0.2em] text-muted">{DIM_LABEL[s.dim].zh}</span>
                        {s.text}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </Section>
          )}
          {j && (
            <Section title="寄物所的建議">
              <p className="text-sm leading-7">{j.advice}</p>
            </Section>
          )}
        </div>
      </div>
    </article>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="px-5 py-6 sm:px-8">
      <h3 className="font-display text-sm tracking-[0.2em]">{title}</h3>
      <div className="mt-4">{children}</div>
    </section>
  );
}
