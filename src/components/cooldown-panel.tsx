"use client";

// 冷靜期：AI 建議天數 + 使用者可自行調整
import { CooldownCalendar } from "@/components/charts";
import { RingBadge } from "@/components/ring-badge";
import type { Advice } from "@/lib/wish";

const MAX_DAYS = 30;

const COPY: Record<Advice, { title: string; body: (days: number) => string }> = {
  buy: {
    title: "可以準備入手了",
    body: (d) => (d === 0 ? "不用等，想好了就可以下單。" : `給自己 ${d} 天比比價、確認一下規格再下單。`),
  },
  hold: {
    title: "寄物所開給你的封存單建議：",
    body: (d) => `先封存 ${d} 天。等到開封日你還想買，再說。`,
  },
  let_go: {
    title: "寄物所開給你的封存單建議：",
    body: (d) => `${d} 天後再回來看看，說不定你已經忘了它。`,
  },
};

export function CooldownPanel({
  days,
  aiDays,
  advice,
  onChange,
}: {
  days: number;
  aiDays: number;
  advice: Advice;
  onChange: (days: number) => void;
}) {
  const adjusted = days !== aiDays;
  const set = (n: number) => onChange(Math.min(MAX_DAYS, Math.max(0, n)));

  return (
    <div className="grid items-center gap-8 sm:grid-cols-[150px_1fr]">
      <RingBadge
        text={adjusted ? "Your cool down · " : "Suggested cool down · "}
        spin
        className="mx-auto w-36 sm:w-full"
      >
        <div>
          <p className="font-display text-5xl font-medium">{String(days).padStart(2, "0")}</p>
          <p className="font-display text-[11px] tracking-[0.3em] text-muted">{days === 0 ? "GO AHEAD" : "DAYS"}</p>
        </div>
      </RingBadge>

      <div>
        <p className="font-display text-xl tracking-[0.1em]">{COPY[advice].title}</p>
        <p className="mt-2 text-sm leading-7 text-muted">{COPY[advice].body(days)}</p>

        {/* 調整天數 */}
        <div className="mt-6">
          <div className="flex items-baseline justify-between text-xs">
            <label htmlFor="cooldown" className="text-muted">
              冷靜期（可自行調整）
            </label>
            <span className="text-muted">
              <span aria-hidden className="mr-1.5 inline-block h-2.5 w-px bg-accent align-middle" />
              AI 建議 {aiDays} 天
              {adjusted && (
                <button
                  type="button"
                  onClick={() => onChange(aiDays)}
                  className="ml-3 text-paper underline underline-offset-4 hover:text-accent"
                >
                  恢復建議
                </button>
              )}
            </span>
          </div>
          <div className="mt-3 flex items-center gap-3">
            <StepButton label="少一天" onClick={() => set(days - 1)} disabled={days <= 0}>
              −
            </StepButton>
            <div className="relative flex-1">
              <input
                id="cooldown"
                type="range"
                min={0}
                max={MAX_DAYS}
                step={1}
                value={days}
                onChange={(e) => set(Number(e.target.value))}
                aria-valuetext={`${days} 天`}
                className="w-full cursor-pointer accent-paper"
              />
              {/* AI 建議的位置 */}
              <span
                aria-hidden
                className="pointer-events-none absolute -bottom-3 h-2 w-px bg-accent"
                style={{ left: `calc(${(aiDays / MAX_DAYS) * 100}% + ${8 - (aiDays / MAX_DAYS) * 16}px)` }}
              />
            </div>
            <StepButton label="多一天" onClick={() => set(days + 1)} disabled={days >= MAX_DAYS}>
              +
            </StepButton>
          </div>
          <div className="mt-4 flex justify-between text-[10px] text-muted">
            <span>0 天</span>
            <span>{MAX_DAYS} 天</span>
          </div>
        </div>

        <div className="mt-6 border-t border-line pt-5">
          <CooldownCalendar days={days} />
        </div>
      </div>
    </div>
  );
}

function StepButton({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className="grid size-8 shrink-0 place-items-center border border-line text-lg leading-none transition-colors hover:border-paper disabled:opacity-30"
    >
      {children}
    </button>
  );
}
