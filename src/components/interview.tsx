"use client";

import { useEffect, useRef, useState } from "react";
import { PriceEquivalents } from "@/components/charts";
import { IconBag, IconKey, IconSend } from "@/components/illustrations";
import { MAX_QUESTIONS } from "@/lib/wish";

const nt = new Intl.NumberFormat("zh-TW");

export type Turn =
  | { role: "assistant"; reply: string; question: string; quickReplies: string[] }
  | { role: "user"; content: string };

interface Props {
  turns: Turn[];
  product: { name: string; price: number; photo: string | null };
  pending: boolean;
  error: string;
  done: boolean;
  onAnswer: (text: string) => void;
  onFinish: () => void;
  onRetry: () => void;
  onShowResult: () => void;
}

export function Interview({
  turns,
  product,
  pending,
  error,
  done,
  onAnswer,
  onFinish,
  onRetry,
  onShowResult,
}: Props) {
  const [draft, setDraft] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const answered = turns.filter((t) => t.role === "user").length;
  const last = turns.at(-1);
  const waitingForUser = !pending && !done && !error && last?.role === "assistant";

  // 新訊息出現時捲到底，並在桌機上自動聚焦輸入框
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    if (waitingForUser && window.matchMedia("(pointer: fine)").matches) {
      inputRef.current?.focus({ preventScroll: true });
    }
  }, [turns.length, pending, waitingForUser]);

  function send(text: string) {
    const value = text.trim();
    if (!value || !waitingForUser) return;
    onAnswer(value);
    setDraft("");
  }

  // 每一則櫃台訊息對應的題號
  const questionNos: number[] = [];
  for (let i = 0, n = 0; i < turns.length; i++) {
    const t = turns[i];
    if (t.role === "assistant" && t.question) n++;
    questionNos.push(n);
  }

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[1fr_300px]">
      {/* 對話視窗 */}
      <div className="border border-line bg-ink-deep shadow-[0_30px_80px_-30px_rgb(0_0_0/0.6)]">
        <div className="flex items-center justify-between border-b border-line px-5 py-3">
          <div className="flex items-center gap-3">
            <Avatar />
            <div>
              <p className="font-display text-sm tracking-[0.15em]">寄物所櫃台</p>
              <p className="flex items-center gap-1.5 text-[11px] text-muted">
                <span className={`size-1.5 rounded-full ${done ? "bg-muted" : "animate-pulse bg-paper"}`} />
                {done ? "判定完成" : pending ? "思考中⋯" : "對話中"}
              </p>
            </div>
          </div>
          <p className="font-display text-[11px] tracking-[0.2em] text-muted">
            Q {Math.min(answered + (done ? 0 : 1), MAX_QUESTIONS)} / {MAX_QUESTIONS}
          </p>
        </div>

        <div
          ref={listRef}
          className="grid-paper max-h-[64vh] min-h-80 space-y-6 overflow-y-auto px-4 py-8 sm:px-8 lg:h-[540px] lg:max-h-none"
          aria-live="polite"
        >
          {turns.map((t, i) => {
            if (t.role === "assistant") {
              return (
                <div key={i} className="rise flex gap-3">
                  <Avatar />
                  <div className="min-w-0 max-w-[85%]">
                    {t.question && (
                      <p className="mb-1 font-display text-[10px] tracking-[0.25em] text-muted">QUESTION {String(questionNos[i]).padStart(2, "0")}</p>
                    )}
                    <div className="border border-line bg-ink px-4 py-3 text-sm leading-7">
                      {t.reply && <p className="text-muted">{t.reply}</p>}
                      {t.question && <p>{t.question}</p>}
                    </div>
                  </div>
                </div>
              );
            }
            return (
              <div key={i} className="rise flex justify-end">
                <p className="max-w-[85%] bg-paper px-4 py-3 text-sm leading-7 whitespace-pre-wrap text-ink">{t.content}</p>
              </div>
            );
          })}

          {pending && (
            <div className="flex items-center gap-3" role="status" aria-label="櫃台思考中">
              <Avatar />
              <p className="typing flex gap-1 border border-line bg-ink px-4 py-2 text-lg leading-none">
                <span>·</span>
                <span>·</span>
                <span>·</span>
              </p>
            </div>
          )}

          {error && (
            <div role="alert" className="border-l-2 border-accent bg-ink pl-3 text-sm leading-relaxed">
              <p>{error}</p>
              <button type="button" onClick={onRetry} className="mt-2 text-xs underline underline-offset-4 hover:text-accent">
                再試一次
              </button>
            </div>
          )}

          {done && (
            <div className="rise flex justify-center pt-2">
              <button
                type="button"
                onClick={onShowResult}
                className="border border-paper bg-ink px-5 py-2.5 font-display text-sm tracking-[0.2em] transition-colors hover:bg-paper hover:text-ink"
              >
                看估價分析結果 ↓
              </button>
            </div>
          )}
        </div>

        {/* 輸入區 */}
        {!done && (
          <div className="border-t border-line px-4 py-5 sm:px-8">
            {waitingForUser && last.role === "assistant" && last.quickReplies.length > 0 && (
              <div className="mb-4 flex flex-wrap gap-2">
                {last.quickReplies.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => send(q)}
                    className="border border-line px-3 py-1.5 text-xs transition-colors hover:border-paper hover:bg-paper hover:text-ink"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                send(draft);
              }}
              className="flex items-end gap-3 border-b border-line focus-within:border-paper"
            >
              <label htmlFor="answer" className="sr-only">
                你的回答
              </label>
              <textarea
                ref={inputRef}
                id="answer"
                rows={2}
                maxLength={500}
                value={draft}
                disabled={!waitingForUser}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  // 中文輸入法選字時按 Enter 不送出
                  if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    send(draft);
                  }
                }}
                placeholder={waitingForUser ? "自己打字回答，Enter 送出" : "等待櫃台回覆⋯"}
                className="min-w-0 flex-1 resize-none bg-transparent py-2 text-sm leading-6 outline-none placeholder:text-paper/30 disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={!waitingForUser || !draft.trim()}
                aria-label="送出回答"
                className="mb-1 grid size-9 shrink-0 place-items-center border border-line transition-colors hover:border-paper disabled:opacity-30"
              >
                <IconSend className="size-4" />
              </button>
            </form>
            {answered >= 1 && (
              <div className="mt-3 text-right text-xs text-muted">
                <button
                  type="button"
                  onClick={onFinish}
                  disabled={!waitingForUser}
                  className="underline-offset-4 hover:text-paper hover:underline disabled:opacity-40"
                >
                  資訊夠了，直接看判定 →
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 櫃台上的商品（桌機固定在畫面上） */}
      <aside className="border border-line lg:sticky lg:top-24">
        <div className="relative grid aspect-[4/3] place-items-center overflow-hidden border-b border-line text-muted">
          {product.photo ? (
                        <>
              {/* eslint-disable-next-line @next/next/no-img-element -- 使用者上傳的 data URL */}
              <img src={product.photo} alt="" aria-hidden className="absolute inset-0 size-full scale-125 object-cover opacity-40 blur-lg" />
              {/* eslint-disable-next-line @next/next/no-img-element -- 使用者上傳的 data URL */}
              <img src={product.photo} alt={product.name} className="absolute inset-0 size-full object-contain p-3" />
            </>
          ) : (
            <IconBag className="size-14" />
          )}
          <span className="absolute top-3 left-3 bg-ink px-2 py-0.5 font-display text-[10px] tracking-[0.25em] text-paper">
            ON THE COUNTER
          </span>
        </div>
        <div className="p-5">
          <p className="text-sm leading-snug">{product.name}</p>
          <p className="mt-1 font-display text-3xl">NT$ {nt.format(product.price)}</p>
          <div className="mt-5 border-t border-line pt-4">
            <p className="mb-3 text-xs text-muted">這筆錢相當於</p>
            <PriceEquivalents price={product.price} />
          </div>
          <div className="mt-5 border-t border-line pt-4">
            <ol className="flex gap-1.5" aria-label={`已回答 ${answered} 題，最多 ${MAX_QUESTIONS} 題`}>
              {Array.from({ length: MAX_QUESTIONS }, (_, i) => (
                <li key={i} aria-hidden className={`h-1 flex-1 ${done || i < answered ? "bg-paper" : "bg-line"}`} />
              ))}
            </ol>
            <p className="mt-3 text-xs leading-relaxed text-muted">
              {done ? "判定完成。" : "分數會在問答結束後才揭曉，照直覺回答就好。"}
            </p>
          </div>
        </div>
      </aside>
    </div>
  );
}

function Avatar() {
  return (
    <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full border border-line bg-ink">
      <IconKey className="size-4" />
    </span>
  );
}
