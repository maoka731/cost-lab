"use client";

import { useRef, useState } from "react";
import { DimBars, PriceEquivalents, RadarChart, ValueStats } from "@/components/charts";
import { CooldownPanel } from "@/components/cooldown-panel";
import { CounterDesk } from "@/components/counter-desk";
import { DIM_ICON, LockerWall } from "@/components/illustrations";
import { Interview, type Turn } from "@/components/interview";
import { MyLocker } from "@/components/my-locker";
import { PhotoPicker } from "@/components/photo-picker";
import { RingBadge } from "@/components/ring-badge";
import { OutlineWord, Reveal } from "@/components/scroll-fx";
import { SettingsDrawer } from "@/components/settings-drawer";
import { SiteHeader } from "@/components/site-header";
import type { TicketFaceData } from "@/components/ticket-card";
import { TicketReveal } from "@/components/ticket-reveal";
import { createTicket } from "@/lib/tickets";
import { useOpenAISettings } from "@/lib/use-openai-settings";
import {
  ADVICE_LABEL,
  DIM_LABEL,
  DIM_ORDER,
  JUDGEMENTS,
  KEY_HEADER,
  TIER_NAME,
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

  const lockerRef = useRef<HTMLDivElement>(null);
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
    setTimeout(() => lockerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 200);
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-8 sm:py-10">
      <SiteHeader current="locker" />

      {/* ── 01 主視覺 ── */}
      <section className="relative grid items-center gap-10 py-14 sm:py-20 lg:grid-cols-[1.15fr_1fr]">
        <div>
          <p className="font-display text-xs tracking-[0.3em] text-muted uppercase">Desire Locker</p>
          <h1 className="dash mt-4 font-display text-4xl leading-tight font-medium tracking-wide sm:text-6xl">
            慾望寄物所
            <span className="mt-2 block text-2xl tracking-[0.08em] text-paper/85 uppercase sm:text-4xl">
              Leave it here. Decide later.
            </span>
          </h1>
          <p className="mt-6 max-w-xl text-sm leading-7 text-muted">
            想買什麼，先寄放在這裡。寫下商品、價格和理由，櫃台會跟你聊幾句，再從四個面向給你一張寄物所判定。
          </p>
          <ol className="mt-8 grid max-w-lg grid-cols-3 border-y border-line text-center">
            {["寄放", "對話", "判定"].map((step, i) => (
              <li key={step} className={`py-3 ${i < 2 ? "border-r border-line" : ""}`}>
                <span className="block font-display text-[10px] tracking-[0.3em] text-muted">0{i + 1}</span>
                <span className="font-display text-sm tracking-[0.2em]">{step}</span>
              </li>
            ))}
          </ol>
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

      {/* ── 02 四個面向 ── */}
      <DimIntro />

      {/* ── 03 我的寄物櫃 ── */}
      <div ref={lockerRef} className="scroll-mt-6">
        <MyLocker />
      </div>

      {/* ── 04 寄物單 + 櫃台 ── */}
      <section aria-labelledby="checkin-title" className="relative mt-20 border-t border-line">
        <TabLabel id="checkin-title">寄物單 · Check-in</TabLabel>

        <div className="grid border-b border-line lg:grid-cols-[2fr_1fr]">
          <form onSubmit={start} className="px-1 py-12 sm:px-10 lg:border-r lg:border-line">
            <h2 className="dash dash-center text-center font-display text-xl tracking-[0.15em] uppercase">
              我想買的是
            </h2>

            <fieldset disabled={locked} className="contents">
              <div className="mt-10 grid gap-8 sm:grid-cols-[3fr_2fr]">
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
                <Field label="價格（新台幣）" htmlFor="price">
                  <div className="flex items-baseline border-b border-line focus-within:border-paper">
                    <span className="pr-2 text-sm text-muted">NT$</span>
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
                      className="w-full min-w-0 bg-transparent py-2 text-sm outline-none placeholder:text-paper/30 disabled:opacity-60"
                    />
                  </div>
                </Field>
              </div>

              <Field label="為什麼想買？" htmlFor="reason" className="mt-8">
                <textarea
                  id="reason"
                  required
                  maxLength={1000}
                  rows={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="先簡單寫一句就好，櫃台會再問你，例如：看到限時特價"
                  className={`${inputClass} resize-none leading-7`}
                />
                <span className="mt-1 block text-right text-[11px] text-muted">{reason.length} / 1000</span>
              </Field>
            </fieldset>

            <div className="mt-6 grid gap-6 sm:grid-cols-2 sm:items-center">
              <PhotoPicker id="form-photo" photo={photo} onChange={setPhoto} disabled={locked} />
              <div className="border-l-0 border-line sm:border-l sm:pl-6">
                <p className="text-xs text-muted">{price && Number.isFinite(priceNum) ? "這筆錢相當於" : "價格換算"}</p>
                <div className="mt-3">
                  <PriceEquivalents price={priceNum} />
                </div>
              </div>
            </div>

            <div className="mt-10 flex flex-col items-center gap-3">
              {locked ? (
                <button
                  type="button"
                  onClick={reset}
                  className="border-b-2 border-line px-1 pb-1 text-sm transition-colors hover:border-paper"
                >
                  重新寄放一件
                </button>
              ) : (
                <button
                  type="submit"
                  className="border-b-2 border-accent px-1 pb-1 text-sm transition-colors hover:text-accent"
                >
                  寄放，開始對話
                </button>
              )}
              {!hasKey && (
                <p className="text-xs text-muted">
                  尚未設定 API Key ·{" "}
                  <button type="button" onClick={() => openSettings()} className="underline underline-offset-4 hover:text-paper">
                    到櫃台放上鑰匙
                  </button>
                </p>
              )}
            </div>
          </form>

          {/* 右側：櫃台 */}
          <aside className="border-t border-line lg:border-t-0">
            <CounterDesk settings={settings} onOpen={() => openSettings()} />
          </aside>
        </div>
      </section>

      {/* ── 05 諮詢室 ── */}
      {phase !== "form" && (
        <section
          ref={interviewRef}
          aria-labelledby="interview-title"
          className="relative mt-24 scroll-mt-6 overflow-clip pt-10"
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

      {/* ── 06 寄物所判定 ── */}
      {judgement && (
        <section
          ref={resultRef}
          aria-labelledby="verdict-title"
          className="relative mt-28 scroll-mt-6 overflow-clip pt-10"
        >
          <JudgementView
            judgement={judgement}
            days={cooldownDays}
            onDaysChange={setCooldownDays}
            price={priceNum}
            budget={settings.monthlyBudget}
            ticketSaved={ticketSaved}
            onCreateTicket={() => setRevealOpen(true)}
            onViewLocker={() => lockerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
            onOpenSettings={() => openSettings()}
          />
        </section>
      )}

      <footer className="mt-20 flex flex-col gap-2 border-t border-line pt-4 font-display text-[11px] tracking-[0.2em] text-muted uppercase sm:flex-row sm:justify-between">
        <span>Costing Lab · 慾望寄物所</span>
        <span>BYOK · Analysis by OpenAI</span>
      </footer>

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

const inputClass =
  "w-full border-b border-line bg-transparent py-2 text-sm outline-none placeholder:text-paper/30 focus:border-paper disabled:opacity-60";

function Field({
  label,
  htmlFor,
  className = "",
  children,
}: {
  label: string;
  htmlFor: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="block text-xs text-muted">
        {label}
      </label>
      {children}
    </div>
  );
}

// 參考圖中「SCROLL DOWN」那種壓在線上的小標籤
function TabLabel({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 border-x border-line bg-ink px-4 sm:px-6">
      <p id={id} className="font-display text-[11px] tracking-[0.25em] whitespace-nowrap uppercase">
        {children}
      </p>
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

/* 四個面向介紹 */
function DimIntro() {
  return (
    <section aria-labelledby="dims-title" className="relative overflow-x-clip pt-6 pb-20">
      <Reveal className="text-center">
        <p className="font-display text-xs tracking-[0.3em] text-muted uppercase">How we judge</p>
        <h2 id="dims-title" className="mt-3 font-display text-3xl font-medium tracking-wide sm:text-5xl">
          寄物所會從四個面向判定
        </h2>
      </Reveal>
      <ul className="mt-12 grid border-y border-line sm:grid-cols-2 lg:grid-cols-4">
        {DIM_ORDER.map((d, i) => {
          const Icon = DIM_ICON[d];
          return (
            <li
              key={d}
              className={`border-line ${i < 3 ? "border-b" : ""} ${i >= 2 ? "sm:border-b-0" : ""} ${
                i % 2 === 0 ? "sm:border-r" : ""
              } ${i === 1 ? "lg:border-r" : ""} lg:border-b-0`}
            >
              <Reveal delay={i * 120} className="flex items-center gap-5 px-6 py-8 sm:flex-col sm:text-center">
                <span className="grid size-16 shrink-0 place-items-center rounded-full border border-line">
                  <Icon className="size-7" />
                </span>
                <div>
                  <p className="font-display text-[11px] tracking-[0.3em] text-muted">{DIM_LABEL[d].en}</p>
                  <p className="mt-1 font-display text-lg tracking-wide">{DIM_LABEL[d].zh}</p>
                  <p className="mt-1 text-xs text-muted">{DIM_LABEL[d].desc}</p>
                </div>
              </Reveal>
            </li>
          );
        })}
      </ul>
    </section>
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
  onViewLocker,
  onOpenSettings,
}: {
  judgement: Judgement;
  days: number;
  onDaysChange: (days: number) => void;
  price: number;
  budget: number | null;
  ticketSaved: boolean;
  onCreateTicket: () => void;
  onViewLocker: () => void;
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
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <span
              className={`border px-3 py-1 font-display text-sm tracking-[0.15em] ${
                ssr ? "gold-text border-[var(--gold)]" : "border-paper"
              }`}
            >
              {TIER_NAME[meta.tier]}
            </span>
            <span
              className={`px-3 py-1 font-display text-sm tracking-[0.15em] ${
                meta.advice === "buy" ? "bg-paper text-ink" : meta.advice === "hold" ? "border border-line" : "bg-accent text-paper"
              }`}
            >
              {ADVICE_LABEL[meta.advice]}
            </span>
          </div>
          <p className="mx-auto mt-6 max-w-xl text-base leading-8">{judgement.headline}</p>
        </Reveal>
      </div>

      {/* 內容 */}
      <div className="relative mt-16 grid items-start gap-8 lg:grid-cols-[5fr_7fr]">
        <aside className="border border-line bg-ink-deep p-6 lg:sticky lg:top-6">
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
                  <button
                    type="button"
                    onClick={onViewLocker}
                    className="border-b-2 border-line px-1 pb-1 text-sm transition-colors hover:border-paper"
                  >
                    查看我的寄物櫃 ↑
                  </button>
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
