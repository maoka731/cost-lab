"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { LockerPageHeader } from "@/components/locker-tabs";
import { DimBars, PriceEquivalents, RadarChart, ValueStats } from "@/components/charts";
import { CooldownPanel } from "@/components/cooldown-panel";
import { CounterDesk, CounterStrip } from "@/components/counter-desk";
import { DIM_ICON } from "@/components/illustrations";
import { Interview, type Turn } from "@/components/interview";
import { PhotoPicker } from "@/components/photo-picker";
import { OutlineWord, Reveal } from "@/components/scroll-fx";
import { SettingsDrawer } from "@/components/settings-drawer";
import type { TicketFaceData } from "@/components/ticket-card";
import { TicketReveal } from "@/components/ticket-reveal";
import { createTicket } from "@/lib/tickets";
import { useOpenAISettings } from "@/lib/use-openai-settings";
import {
  ADVICE_LABEL,
  DIM_LABEL,
  JUDGEMENTS,
  KEY_HEADER,
  type Advice,
  type ChatMessage,
  type Judgement,
  type WishResponse,
} from "@/lib/wish";

type Phase = "form" | "chat" | "done";

function toHistory(turns: Turn[]): ChatMessage[] {
  return turns.map((t) =>
    t.role === "assistant"
      ? { role: "assistant", content: [t.reply, t.question].filter(Boolean).join("\n") }
      : { role: "user", content: t.content },
  );
}

export function DesireLocker() {
  const { settings, save, clearKey } = useOpenAISettings();
  const hasKey = settings.apiKey.length > 0;

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsNotice, setSettingsNotice] = useState<string>();

  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [reason, setReason] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);

  const [phase, setPhase] = useState<Phase>("form");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [judgement, setJudgement] = useState<Judgement | null>(null);
  const [cooldownDays, setCooldownDays] = useState(0);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const lastCall = useRef<{ turns: Turn[]; finish: boolean }>({ turns: [], finish: false });

  const [revealOpen, setRevealOpen] = useState(false);
  const [ticketSaved, setTicketSaved] = useState(false);

  const interviewRef = useRef<HTMLElement>(null);
  const resultRef = useRef<HTMLElement>(null);

  function openSettings(notice?: string) {
    setSettingsNotice(notice);
    setSettingsOpen(true);
  }

  async function ask(history: Turn[], finish = false) {
    lastCall.current = { turns: history, finish };
    setPending(true);
    setError("");
    try {
      const res = await fetch("/wish", {
        method: "POST",
        headers: { "Content-Type": "application/json", [KEY_HEADER]: settings.apiKey },
        body: JSON.stringify({
          name,
          price: Number(price),
          reason,
          model: settings.model,
          budget: settings.monthlyBudget,
          history: toHistory(history),
          finish,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "分析失敗，請再試一次。");
        if (res.status === 401) openSettings(data.error);
        return;
      }
      const turn = data as WishResponse;
      if (turn.action === "ask") {
        setTurns([
          ...history,
          { role: "assistant", reply: turn.reply, question: turn.question, quickReplies: turn.quick_replies },
        ]);
      } else {
        setTurns([...history, { role: "assistant", reply: turn.reply, question: "", quickReplies: [] }]);
        setJudgement(turn.judgement);
        setCooldownDays(turn.judgement.cooldown_days);
        setPhase("done");
        setTimeout(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 500);
      }
    } catch {
      setError("網路連線失敗，請再試一次。");
    } finally {
      setPending(false);
    }
  }

  function start(e: React.FormEvent) {
    e.preventDefault();
    if (!hasKey) {
      openSettings("要先在櫃台放上你的 OpenAI API Key，才能請 AI 幫忙分析。");
      return;
    }
    setPhase("chat");
    setTurns([]);
    setJudgement(null);
    setTicketSaved(false);
    setTimeout(() => interviewRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
    ask([]);
  }

  function answer(text: string) {
    const next: Turn[] = [...turns, { role: "user", content: text }];
    setTurns(next);
    ask(next);
  }

  function reset() {
    setPhase("form");
    setTurns([]);
    setJudgement(null);
    setError("");
    setTicketSaved(false);
    setName("");
    setPrice("");
    setReason("");
    setPhoto(null);
  }

  const priceNum = Number(price);
  const locked = phase !== "form";

  const draft: TicketFaceData | null = judgement
    ? {
        name,
        price: priceNum,
        photo,
        category: judgement.category,
        type: judgement.type,
        tier: JUDGEMENTS[judgement.type].tier,
        scores: judgement.scores,
        cooldownDays,
      }
    : null;

  async function confirmTicket() {
    if (!judgement) return;
    await createTicket({
      name,
      price: priceNum,
      photo,
      category: judgement.category,
      type: judgement.type,
      scores: judgement.scores,
      headline: judgement.headline,
      cooldownDays,
      usesPerMonth: judgement.uses_per_month,
      lifespanMonths: judgement.lifespan_months,
    });
    setTicketSaved(true);
    setRevealOpen(false);
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 sm:px-8">
      <LockerPageHeader
        title="寄物單"
        en="Check-in"
        desc={["寫下想買的東西，櫃台會跟你聊幾句，", "再給你一張寄物所判定。"]}
      />

      {/* 櫃台入口：手機／平板放在表單上方的精簡列，桌機放在表單右側 */}
      <div id="counter" className="scroll-mt-20">
        <div className="mt-8 lg:hidden">
          <CounterStrip settings={settings} onOpen={() => openSettings()} />
        </div>
      </div>

      {/* ── 寄物單 + 櫃台 ── */}
      <section aria-labelledby="checkin-title" className="mt-8 grid gap-6 lg:mt-12 lg:grid-cols-[2fr_1fr] lg:items-start lg:gap-8">
        {/* 操作區：較深的底 + 實線框，跟說明文字區隔開 */}
        <form onSubmit={start} className="border border-line bg-ink-deep px-5 py-8 sm:px-10 sm:py-10">
          <header>
            <p className="font-display text-xs tracking-[0.3em] text-accent uppercase">Step 01 · Check-in</p>
            <h2 id="checkin-title" className="mt-2 font-display text-2xl font-medium tracking-wide sm:text-3xl">
              我想買的是⋯
            </h2>
            <p className="mt-2 text-sm leading-7 text-muted">填好下面三格就能開始，櫃台會接著問你幾個問題。</p>
          </header>

          <fieldset disabled={locked} className="mt-8 grid gap-6">
            <div className="grid gap-6 sm:grid-cols-[3fr_2fr]">
              <Field label="商品名稱" htmlFor="name">
                <input
                  id="name"
                  required
                  maxLength={100}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="例如：降噪耳機"
                  className={inputClass}
                />
              </Field>
              <Field label="價格" hint="新台幣" htmlFor="price">
                <div className={`${boxClass} flex items-center gap-2 focus-within:border-paper focus-within:bg-ink has-[:disabled]:opacity-60`}>
                  <span className="text-sm text-muted">NT$</span>
                  <input
                    id="price"
                    required
                    type="number"
                    inputMode="numeric"
                    min={0}
                    step="any"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="0"
                    className="w-full min-w-0 bg-transparent text-base outline-none placeholder:text-paper/35"
                  />
                </div>
              </Field>
            </div>

            <Field label="為什麼想買？" hint="一句話就好" htmlFor="reason">
              <textarea
                id="reason"
                required
                maxLength={1000}
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="例如：看到限時特價、朋友都在用"
                className={`${inputClass} resize-none leading-7`}
              />
              <span className="mt-1.5 block text-right text-[11px] text-muted">{reason.length} / 1000</span>
            </Field>
          </fieldset>

          {/* 選填：照片 + 價格換算 */}
          <div className="mt-6 grid gap-6 border-t border-line-soft pt-6 sm:grid-cols-2">
            <div>
              <p className="mb-3 text-sm font-medium">
                商品照片 <span className="ml-1 text-xs font-normal text-muted">選填</span>
              </p>
              <PhotoPicker id="form-photo" photo={photo} onChange={setPhoto} disabled={locked} />
            </div>
            <div className="bg-paper/[0.03] p-4">
              <p className="text-xs text-muted">{price && Number.isFinite(priceNum) ? "這筆錢相當於" : "價格換算"}</p>
              <div className="mt-3">
                <PriceEquivalents price={priceNum} />
              </div>
            </div>
          </div>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            {locked ? (
              <button
                type="button"
                onClick={reset}
                className="inline-flex items-center justify-center gap-2 border border-paper px-6 py-3.5 font-display text-sm tracking-[0.15em] transition-colors hover:bg-paper/10"
              >
                ↺ 重新寄放一件
              </button>
            ) : (
              <button
                type="submit"
                className="group inline-flex items-center justify-center gap-3 bg-paper px-8 py-4 font-display text-base tracking-[0.2em] text-ink transition-colors hover:bg-accent hover:text-paper"
              >
                寄放，開始對話
                <span aria-hidden className="transition-transform group-hover:translate-x-1">
                  →
                </span>
              </button>
            )}
            {!hasKey && !locked && (
              <p className="text-xs leading-6 text-muted sm:ml-2">
                還沒放上鑰匙？{" "}
                <button type="button" onClick={() => openSettings()} className="text-paper underline underline-offset-4 hover:text-accent">
                  到櫃台設定
                </button>
              </p>
            )}
          </div>
        </form>

        {/* 右側：櫃台（說明 + 設定入口） */}
        <aside className="hidden lg:sticky lg:top-24 lg:block">
          <CounterDesk settings={settings} onOpen={() => openSettings()} />
        </aside>
      </section>

      {/* ── 諮詢室 ── */}
      {phase !== "form" && (
        <section
          ref={interviewRef}
          aria-labelledby="interview-title"
          className="relative mt-24 scroll-mt-20 overflow-clip pt-10"
        >
          <OutlineWord text="Interview" speed={0.3} className="-top-4" />
          <SectionHeading
            id="interview-title"
            step="02"
            en="Interview"
            title="諮詢室"
            desc="櫃台會一次問你一個問題。照直覺回答就好，分數在最後才揭曉。"
          />
          <div className="relative mt-12">
            <Interview
              turns={turns}
              product={{ name, price: priceNum, photo }}
              pending={pending}
              error={error}
              done={phase === "done"}
              onAnswer={answer}
              onFinish={() => ask(turns, true)}
              onRetry={() => ask(lastCall.current.turns, lastCall.current.finish)}
              onShowResult={() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
            />
          </div>
        </section>
      )}

      {/* ── 寄物所判定 ── */}
      {judgement && (
        <section
          ref={resultRef}
          aria-labelledby="verdict-title"
          className="relative mt-28 scroll-mt-20 overflow-clip pt-10"
        >
          <JudgementView
            judgement={judgement}
            days={cooldownDays}
            onDaysChange={setCooldownDays}
            price={priceNum}
            budget={settings.monthlyBudget}
            ticketSaved={ticketSaved}
            onCreateTicket={() => setRevealOpen(true)}
            onOpenSettings={() => openSettings()}
          />
        </section>
      )}


      <SettingsDrawer
        open={settingsOpen}
        notice={settingsNotice}
        settings={settings}
        onSave={save}
        onClear={clearKey}
        onClose={() => setSettingsOpen(false)}
      />

      <TicketReveal
        open={revealOpen}
        draft={draft}
        onPhotoChange={setPhoto}
        onConfirm={confirmTicket}
        onClose={() => setRevealOpen(false)}
      />
    </div>
  );
}

// 可輸入欄位：有底色的實框，一眼看得出「這裡可以填」
const boxClass =
  "w-full border border-paper/30 bg-field px-4 py-3 transition-colors hover:border-paper/60";
const inputClass = `${boxClass} text-base outline-none placeholder:text-paper/35 focus:border-paper focus:bg-ink disabled:opacity-60`;

function Field({
  label,
  hint,
  htmlFor,
  className = "",
  children,
}: {
  label: string;
  hint?: string;
  htmlFor: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="mb-2 block text-sm font-medium">
        {label}
        {hint && <span className="ml-2 text-xs font-normal text-muted">{hint}</span>}
      </label>
      {children}
    </div>
  );
}

function SectionHeading({
  id,
  step,
  en,
  title,
  desc,
}: {
  id: string;
  step: string;
  en: string;
  title: string;
  desc: string;
}) {
  return (
    <Reveal className="relative text-center">
      <p className="font-display text-xs tracking-[0.3em] text-muted uppercase">
        Step {step} · {en}
      </p>
      <h2 id={id} className="dash dash-center mt-3 font-display text-4xl font-medium tracking-wide sm:text-5xl">
        {title}
      </h2>
      <p className="mx-auto mt-6 max-w-md text-sm leading-7 text-muted">{desc}</p>
    </Reveal>
  );
}

/* 判定結果：左側雷達圖固定，右側內容隨捲動進場 */
function JudgementView({
  judgement,
  days,
  onDaysChange,
  price,
  budget,
  ticketSaved,
  onCreateTicket,
  onOpenSettings,
}: {
  judgement: Judgement;
  days: number;
  onDaysChange: (days: number) => void;
  price: number;
  budget: number | null;
  ticketSaved: boolean;
  onCreateTicket: () => void;
  onOpenSettings: () => void;
}) {
  const meta = JUDGEMENTS[judgement.type];
  const ssr = meta.tier === "SSR";

  return (
    <>
      <OutlineWord text="Verdict" speed={0.3} className="-top-4" />

      {/* 標題 */}
      <div className="relative">
        <Reveal className="text-center">
          <p className="font-display text-xs tracking-[0.3em] text-muted uppercase">Step 03 · Verdict</p>
          <p className="mt-3 text-sm tracking-[0.3em] text-muted">寄物所判定</p>
          <h2 id="verdict-title" className="mt-2 font-display text-5xl font-medium tracking-wide sm:text-7xl">
            {meta.name}
          </h2>
          {/* 建議標籤：建議買 = 白色、寄放觀察 = 空心、建議放手 = 紅色 */}
          <div className="mt-6 flex justify-center">
            <span
              className={`border px-4 py-1.5 font-display text-sm tracking-[0.2em] ${ADVICE_TAG[meta.advice]}`}
            >
              {ADVICE_LABEL[meta.advice]}
            </span>
          </div>
          <p className="mx-auto mt-6 max-w-xl text-base leading-8">{judgement.headline}</p>
        </Reveal>
      </div>

      {/* 內容 */}
      <div className="relative mt-16 grid items-start gap-8 lg:grid-cols-[5fr_7fr]">
        <aside className="border border-line bg-ink-deep p-6 lg:sticky lg:top-24">
          <p className="font-display text-[11px] tracking-[0.3em] text-muted uppercase">Score</p>
          <RadarChart scores={judgement.scores} className="mx-auto mt-2 w-full max-w-sm" />
          <div className="mt-4 border-t border-line pt-6">
            <DimBars scores={judgement.scores} />
          </div>
        </aside>

        <div className="space-y-8">
          <Card no="01" title="為什麼這樣判定">
            <p className="text-sm leading-7">{judgement.analysis}</p>
          </Card>

          <Card no="02" title="算一算划不划算">
            <ValueStats
              price={price}
              usesPerMonth={judgement.uses_per_month}
              lifespanMonths={judgement.lifespan_months}
              budget={budget}
              onOpenSettings={onOpenSettings}
            />
          </Card>

          <Card no="03" title="對話中的線索">
            <ul className="space-y-4">
              {judgement.signals.map((s, i) => {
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
          </Card>

          <Card no="04" title="寄物所的建議">
            <p className="text-sm leading-7">{judgement.advice}</p>
            <div className="mt-8 border-t border-line pt-8">
              <CooldownPanel days={days} aiDays={judgement.cooldown_days} advice={meta.advice} onChange={onDaysChange} />
            </div>
          </Card>

          {/* 成立寄物單 */}
          <Reveal>
            <div
              className={`flex flex-col items-center gap-4 border px-6 py-12 text-center ${
                ssr ? "border-[var(--gold)] shadow-[0_0_40px_rgb(212_178_106/0.15)]" : "border-paper"
              }`}
            >
              {ticketSaved ? (
                <>
                  <p className="font-display text-xl tracking-[0.15em]">已放進你的寄物櫃</p>
                  <Link
                    href="/locker/my"
                    className="border-b-2 border-line px-1 pb-1 text-sm transition-colors hover:border-paper"
                  >
                    查看我的寄物櫃 →
                  </Link>
                </>
              ) : (
                <>
                  <p className="font-display text-[11px] tracking-[0.3em] text-muted uppercase">New ticket</p>
                  <p className="max-w-sm text-sm leading-7 text-muted">
                    {meta.advice === "buy"
                      ? "判定建議買。也可以把它寄放成一張寄物單，收藏這次的判定。"
                      : `把它封存 ${days} 天，到了開封日再回來決定要不要買。`}
                  </p>
                  <button
                    type="button"
                    onClick={onCreateTicket}
                    className={`mt-2 border px-8 py-3 font-display text-sm tracking-[0.25em] transition-colors ${
                      ssr
                        ? "border-[var(--gold)] text-[var(--gold-light)] hover:bg-[var(--gold)]/10"
                        : "border-paper hover:bg-paper hover:text-ink"
                    }`}
                  >
                    成立寄物單
                  </button>
                </>
              )}
            </div>
          </Reveal>
        </div>
      </div>
    </>
  );
}

const ADVICE_TAG: Record<Advice, string> = {
  buy: "border-paper bg-paper text-ink",
  hold: "border-paper text-paper",
  let_go: "border-accent bg-accent text-paper",
};

function Card({ no, title, children }: { no: string; title: string; children: React.ReactNode }) {
  return (
    <Reveal>
      <article className="border border-line p-6 sm:p-8">
        <header className="flex items-baseline gap-4">
          <span className="font-display text-3xl text-muted">{no}</span>
          <h3 className="font-display text-lg tracking-[0.15em]">{title}</h3>
        </header>
        <div className="mt-6">{children}</div>
      </article>
    </Reveal>
  );
}
