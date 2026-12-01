"use client";

// 櫃台：API Key、模型與每月規劃零用錢的設定入口
import type { OpenAISettings } from "@/lib/use-openai-settings";
import { MODELS, checkKeyFormat } from "@/lib/wish";

const nt = new Intl.NumberFormat("zh-TW");

const stroke = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

function CounterIllustration({ hasKey, hasBudget }: { hasKey: boolean; hasBudget: boolean }) {
  return (
    <svg viewBox="0 0 280 150" className="w-full" aria-hidden>
      {/* 吊牌 */}
      <path {...stroke} d="M110 0v14M170 0v14" strokeOpacity={0.6} />
      <rect {...stroke} x="96" y="14" width="88" height="26" />
      <text x="140" y="31" textAnchor="middle" className="fill-current font-display text-[11px] tracking-[0.3em]">
        RECEPTION
      </text>

      {/* 天秤：衡量值不值得 */}
      <path {...stroke} d="M68 92V52" />
      <path {...stroke} d="M56 92h24" />
      <circle {...stroke} cx="68" cy="49" r="3" />
      <path {...stroke} d="M42 56h52" />
      <path {...stroke} d="M42 56l-7 17M42 56l7 17" strokeOpacity={0.7} />
      <path {...stroke} d="M33 73h18a9 5 0 0 1-18 0z" />
      <path {...stroke} d="M94 56l-7 17M94 56l7 17" strokeOpacity={0.7} />
      <path {...stroke} d="M85 73h18a9 5 0 0 1-18 0z" />

      {/* 零用錢存錢筒 */}
      <path {...stroke} d="M128 92V70a4 4 0 0 1 4-4h28a4 4 0 0 1 4 4v22" />
      <path {...stroke} d="M138 66v-4h16v4" />
      <path {...stroke} d="M140 76h12" strokeOpacity={0.6} />
      {hasBudget ? (
        <>
          <ellipse cx="146" cy="86" rx="9" ry="3" fill="currentColor" />
          <ellipse cx="146" cy="81" rx="9" ry="3" fill="currentColor" opacity={0.75} />
        </>
      ) : (
        <ellipse {...stroke} cx="146" cy="86" rx="9" ry="3" strokeDasharray="2 3" />
      )}

      {/* 鑰匙掛架 */}
      <path {...stroke} d="M214 92V52h30" />
      <path {...stroke} d="M236 52v8" />
      {hasKey ? (
        <g>
          <circle {...stroke} cx="236" cy="66" r="5" />
          <path {...stroke} d="M236 71v14M236 79h4M236 84h3" />
          <rect x="242" y="62" width="20" height="11" rx="1.5" fill="var(--paper)" />
          <text x="252" y="70" textAnchor="middle" className="fill-[var(--ink)] font-display text-[6px] tracking-wider">
            KEY
          </text>
        </g>
      ) : (
        <circle {...stroke} cx="236" cy="66" r="5" strokeDasharray="2 2.5" strokeOpacity={0.6} />
      )}

      {/* 櫃台桌 */}
      <rect {...stroke} x="8" y="92" width="264" height="8" />
      <path {...stroke} d="M16 100v48M264 100v48" />
      {[48, 80, 112, 144, 176, 208, 240].map((x) => (
        <path key={x} d={`M${x} 106v36`} stroke="currentColor" strokeOpacity={0.3} />
      ))}
    </svg>
  );
}

export function CounterDesk({ settings, onOpen }: { settings: OpenAISettings; onOpen: () => void }) {
  // 格式不對的金鑰當作沒放：不顯示「已放上 ✓」，改成提醒
  const badKey = settings.apiKey.length > 0 && checkKeyFormat(settings.apiKey) !== null;
  const hasKey = settings.apiKey.length > 0 && !badKey;
  const model = MODELS.find((m) => m.id === settings.model) ?? MODELS[0];

  return (
    <div className={`flex flex-col border p-6 ${hasKey ? "border-line-soft" : "border-accent/70"}`}>
      <div className="flex items-center justify-between">
        <p className="font-display text-xs tracking-[0.3em] text-muted uppercase">Counter</p>
        {!hasKey && (
          <span className="animate-pulse bg-accent px-1.5 py-0.5 font-display text-[10px] tracking-[0.15em]">
            {badKey ? "鑰匙有問題" : "先放上鑰匙"}
          </span>
        )}
      </div>
      <h2 className="mt-1 font-display text-xl font-medium tracking-wide">櫃台</h2>
      <p className="mt-1 text-xs leading-6 text-muted">分析用的鑰匙、模型和零用錢都在這裡設定。</p>

      <button
        type="button"
        onClick={onOpen}
        className="mt-5 block w-full text-paper/70 transition-colors hover:text-paper"
        aria-label="打開櫃台設定"
      >
        <CounterIllustration hasKey={hasKey} hasBudget={settings.monthlyBudget !== null} />
      </button>

      <dl className="mt-5 divide-y divide-line-soft text-xs">
        <Row label="鑰匙（API Key）">
          {hasKey ? <span>已放上 ✓</span> : <span className="text-accent">{badKey ? "格式不對" : "尚未放上"}</span>}
        </Row>
        <Row label="分析模型">
          {model.label}
          <span className="block text-[11px] text-muted">約 US$ {model.perRun}/次</span>
        </Row>
        <Row label="每月規劃零用錢">
          {settings.monthlyBudget ? `NT$ ${nt.format(settings.monthlyBudget)}` : <span className="text-muted">未設定</span>}
        </Row>
      </dl>

      <button
        type="button"
        onClick={onOpen}
        className={`mt-5 inline-flex w-full items-center justify-center gap-2 px-4 py-3 font-display text-sm tracking-[0.15em] transition-colors ${
          hasKey ? "border border-paper/60 hover:border-paper hover:bg-paper/10" : "bg-accent text-paper hover:bg-accent/85"
        }`}
      >
        {hasKey ? "調整櫃台設定" : badKey ? "重新放上鑰匙" : "放上鑰匙"} <span aria-hidden>→</span>
      </button>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2.5">
      <dt className="text-muted">{label}</dt>
      <dd className="text-right">{children}</dd>
    </div>
  );
}

/* 手機／平板用的精簡櫃台列：放在寄物單表單上方，只佔一行 */
export function CounterStrip({ settings, onOpen }: { settings: OpenAISettings; onOpen: () => void }) {
  const badKey = settings.apiKey.length > 0 && checkKeyFormat(settings.apiKey) !== null;
  const hasKey = settings.apiKey.length > 0 && !badKey;
  const model = MODELS.find((m) => m.id === settings.model) ?? MODELS[0];

  return (
    <div
      className={`flex items-center gap-3 border px-3 py-3 sm:gap-4 sm:px-4 ${
        hasKey ? "border-line" : "border-accent bg-accent/10"
      }`}
    >
      <span
        aria-hidden
        className={`grid size-9 shrink-0 place-items-center rounded-full border ${hasKey ? "border-line" : "border-accent"}`}
      >
        <svg viewBox="0 0 24 24" className="size-4">
          <g fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
            <circle cx="8" cy="15" r="4" />
            <path d="m10.85 12.15 8.65-8.65M18 5l2 2M15 8l2 2" />
          </g>
        </svg>
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-display text-xs tracking-[0.2em]">
          櫃台 <span className="text-muted">· Counter</span>
        </p>
        <p className="mt-0.5 line-clamp-2 text-xs leading-5 text-muted">
          {hasKey ? (
            <>
              <span className="text-paper">已放上鑰匙 ✓</span> · {model.label}
              {settings.monthlyBudget ? ` · 零用錢 NT$ ${nt.format(settings.monthlyBudget)}` : ""}
            </>
          ) : (
            badKey ? "放上的鑰匙格式不對，請重新貼上 OpenAI API Key" : "第一次使用？先放上你的 OpenAI 鑰匙"
          )}
        </p>
      </div>
      <button
        type="button"
        onClick={onOpen}
        className={`shrink-0 px-3 py-2 font-display text-xs tracking-[0.15em] whitespace-nowrap transition-colors ${
          hasKey ? "border border-line hover:border-paper" : "bg-accent text-paper hover:bg-accent/85"
        }`}
      >
        {hasKey ? "設定" : badKey ? "重新放上" : "放上鑰匙"}
      </button>
    </div>
  );
}
