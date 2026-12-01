"use client";

import { useEffect, useRef, useState } from "react";
import { cleanApiKey, type OpenAISettings } from "@/lib/use-openai-settings";
import { KEY_HEADER, MODELS, checkKeyFormat, isModelId, type ModelId } from "@/lib/wish";

interface Props {
  open: boolean;
  notice?: string;
  settings: OpenAISettings;
  onSave: (next: OpenAISettings) => void;
  onClear: () => void;
  onClose: () => void;
}

// 右側滑出的設定抽屜：用原生 <dialog>，自帶焦點鎖定與 Esc 關閉
export function SettingsDrawer({ open, notice, settings, onSave, onClear, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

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
      aria-labelledby="settings-title"
      className="fixed inset-y-0 right-0 left-auto m-0 h-full max-h-none w-full max-w-md border-l border-line bg-ink-deep p-0 text-paper backdrop:bg-black/60"
    >
      {open && (
        <SettingsForm
          notice={notice}
          settings={settings}
          onSave={(next) => {
            onSave(next);
            onClose();
          }}
          onClear={onClear}
          onClose={onClose}
        />
      )}
    </dialog>
  );
}

function SettingsForm({
  notice,
  settings,
  onSave,
  onClear,
  onClose,
}: Omit<Props, "open">) {
  const [apiKey, setApiKey] = useState(settings.apiKey);
  const [model, setModel] = useState<ModelId>(settings.model);
  const [budget, setBudget] = useState(settings.monthlyBudget ? String(settings.monthlyBudget) : "");
  const current = MODELS.find((m) => m.id === model) ?? MODELS[0];
  const [reveal, setReveal] = useState(false);
  const [keyError, setKeyError] = useState("");
  const [checking, setChecking] = useState(false);

  async function handleSubmit() {
    const b = Number(budget);
    const next = { apiKey: cleanApiKey(apiKey), model, monthlyBudget: Number.isFinite(b) && b > 0 ? b : null };

    // 1. 先看格式：不是 sk- 開頭、夾到中文或空白，直接提醒
    const formatError = checkKeyFormat(apiKey);
    if (formatError) {
      setKeyError(formatError);
      document.getElementById("api-key")?.focus();
      return;
    }

    // 2. 換了新金鑰就向 OpenAI 確認一次（不產生費用）
    if (next.apiKey && next.apiKey !== settings.apiKey) {
      setChecking(true);
      try {
        const res = await fetch("/wish/verify", { method: "POST", headers: { [KEY_HEADER]: next.apiKey } });
        const data: { status: "valid" | "invalid" | "unknown"; message?: string } = await res.json();
        if (data.status === "invalid") {
          setKeyError(data.message ?? "這把金鑰無效，請重新確認。");
          document.getElementById("api-key")?.focus();
          return;
        }
      } catch {
        // 驗證服務連不上時不擋使用者，送出分析時仍會再檢查
      } finally {
        setChecking(false);
      }
    }

    onSave(next);
  }

  return (
    <form
      className="flex h-full flex-col"
      onSubmit={(e) => {
        e.preventDefault();
        if (!checking) handleSubmit();
      }}
    >
      <div className="flex items-center justify-between border-b border-line">
        <h2 id="settings-title" className="px-6 py-4 font-display text-lg tracking-[0.15em] uppercase">
          櫃台設定 <span className="text-muted">/ Settings</span>
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="關閉櫃台設定"
          className="grid size-14 place-items-center border-l border-line text-xl transition-colors hover:bg-paper/5"
        >
          ×
        </button>
      </div>

      <div className="flex-1 space-y-8 overflow-y-auto px-6 py-8">
        {notice && (
          <p role="alert" className="border-l-2 border-accent pl-3 text-sm leading-relaxed">
            {notice}
          </p>
        )}

        <div>
          <label htmlFor="api-key" className="block font-display text-xs tracking-[0.2em] text-muted uppercase">
            OpenAI API Key
          </label>
          <div
            className={`mt-2 flex items-end border-b ${keyError ? "border-accent" : "border-line focus-within:border-paper"}`}
          >
            <input
              id="api-key"
              type={reveal ? "text" : "password"}
              value={apiKey}
              onChange={(e) => {
                setApiKey(e.target.value);
                setKeyError("");
              }}
              onBlur={() => setKeyError(checkKeyFormat(apiKey) ?? "")}
              aria-invalid={keyError ? true : undefined}
              aria-describedby={keyError ? "api-key-error" : "api-key-hint"}
              placeholder="sk-..."
              autoComplete="off"
              spellCheck={false}
              className="min-w-0 flex-1 bg-transparent py-2 text-sm outline-none placeholder:text-paper/30"
            />
            <button
              type="button"
              onClick={() => setReveal((v) => !v)}
              className="shrink-0 px-1 py-2 text-xs text-muted hover:text-paper"
            >
              {reveal ? "隱藏" : "顯示"}
            </button>
          </div>
          {keyError ? (
            <p id="api-key-error" role="alert" className="mt-2 flex gap-2 text-xs leading-relaxed text-accent">
              <span aria-hidden>!</span>
              {keyError}
            </p>
          ) : (
            <p id="api-key-hint" className="mt-2 text-xs leading-relaxed text-muted">
              到 OpenAI 開發者平台的 API Keys 頁面建立，會以「sk-」開頭。
            </p>
          )}
        </div>

        <div>
          <label htmlFor="model" className="block font-display text-xs tracking-[0.2em] text-muted uppercase">
            模型 Model
          </label>
          <div className="relative mt-2">
            <select
              id="model"
              value={model}
              onChange={(e) => {
                if (isModelId(e.target.value)) setModel(e.target.value);
              }}
              className="w-full cursor-pointer appearance-none border-b border-line bg-transparent py-2 pr-8 text-sm outline-none focus:border-paper"
            >
              {MODELS.map((m) => (
                <option key={m.id} value={m.id} className="bg-ink-deep text-paper">
                  {m.label}（{m.note}）
                </option>
              ))}
            </select>
            <svg
              aria-hidden
              viewBox="0 0 24 24"
              className="pointer-events-none absolute top-1/2 right-1 size-4 -translate-y-1/2 fill-none stroke-current stroke-[1.5] text-muted"
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </div>
          <p className="mt-3 text-xs text-muted">
            分析一次約 <span className="font-display text-sm text-paper">US$ {current.perRun}</span>
          </p>
        </div>

        <div>
          <label htmlFor="budget" className="block font-display text-xs tracking-[0.2em] text-muted uppercase">
            每月規劃零用錢（選填）
          </label>
          <div className="mt-2 flex items-baseline border-b border-line focus-within:border-paper">
            <span className="pr-2 text-sm text-muted">NT$</span>
            <input
              id="budget"
              type="number"
              inputMode="numeric"
              min={0}
              step={100}
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              placeholder="例如 5000"
              className="w-full min-w-0 bg-transparent py-2 text-sm outline-none placeholder:text-paper/30"
            />
          </div>
          <p className="mt-2 text-xs leading-relaxed text-muted">你每個月打算給自己花用的錢（不含房租、餐費等固定開銷）。用來評估「划算」，只存在這台裝置。</p>
        </div>

        <div className="space-y-2 border border-line p-4 text-xs leading-relaxed text-muted">
          <p className="font-display tracking-[0.2em] text-paper uppercase">BYOK · 自帶金鑰</p>
          <p>Key 只存在這台裝置的瀏覽器裡（localStorage）。分析時會透過本站的 /wish 轉送給 OpenAI，伺服器不會儲存。</p>
          <p>費用由你的 OpenAI 帳號支付。在共用電腦上使用完畢，記得清除。</p>
        </div>
      </div>

      <div className="flex items-center justify-between gap-4 border-t border-line px-6 py-5">
        <button
          type="button"
          onClick={() => {
            onClear();
            setApiKey("");
            setKeyError("");
          }}
          className="text-xs text-muted underline-offset-4 hover:text-paper hover:underline"
        >
          清除 Key
        </button>
        <button
          type="submit"
          disabled={checking}
          className="border-b-2 border-accent px-1 pb-1 text-sm transition-colors hover:text-accent disabled:cursor-wait disabled:opacity-60"
        >
          {checking ? "確認金鑰中⋯" : "儲存設定"}
        </button>
      </div>
    </form>
  );
}
