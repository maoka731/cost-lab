"use client";

import { useEffect, useRef, useState } from "react";
import { PhotoPicker } from "@/components/photo-picker";
import { TicketBack, TicketCard, type TicketFaceData } from "@/components/ticket-card";
import { JUDGEMENTS, TIER_NAME, type Tier } from "@/lib/wish";

interface Props {
  open: boolean;
  draft: TicketFaceData | null;
  onPhotoChange: (photo: string | null) => void;
  onConfirm: () => Promise<void>;
  onClose: () => void;
}

const TIER_LINE: Record<Tier, string> = {
  SSR: "最高等級的寄物單！這件東西真的值得。",
  SR: "高等級寄物單，它值得被認真考慮。",
  R: "普通等級寄物單，冷靜幾天再決定。",
  N: "最基本的寄物單，先讓它在櫃子裡待一陣子。",
};

// 成立寄物單：卡片先蓋著，再翻面揭曉等級
export function TicketReveal({ open, draft, onPhotoChange, onConfirm, onClose }: Props) {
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
      // 只處理自己的關閉事件：裡面的照片裁切視窗關閉時，事件會往上傳到這裡
      onClose={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      aria-labelledby="reveal-title"
      className="m-auto max-h-[100dvh] w-full max-w-md overflow-y-auto border border-line bg-ink p-0 text-paper backdrop:bg-black/75"
    >
      {open && draft && (
        <RevealContent draft={draft} onPhotoChange={onPhotoChange} onConfirm={onConfirm} onClose={onClose} />
      )}
    </dialog>
  );
}

function RevealContent({
  draft,
  onPhotoChange,
  onConfirm,
  onClose,
}: Omit<Props, "open" | "draft"> & { draft: TicketFaceData }) {
  const [flipped, setFlipped] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setFlipped(true), 700);
    return () => clearTimeout(t);
  }, []);

  const judgement = JUDGEMENTS[draft.type];

  return (
    <div className="flex flex-col items-center px-6 py-8">
      <p className="font-display text-[11px] tracking-[0.3em] text-muted uppercase">New ticket</p>
      <h2 id="reveal-title" className="mt-1 font-display text-xl tracking-[0.15em]">
        成立寄物單
      </h2>

      <div className="flip-scene relative mt-6">
        {flipped && draft.tier === "SSR" && (
          <span
            aria-hidden
            className="burst pointer-events-none absolute inset-0 rounded-full bg-[radial-gradient(circle,rgb(243_225_168/0.6),transparent_65%)]"
          />
        )}
        <div className={`flip-card relative ${flipped ? "is-flipped" : ""}`}>
          <TicketBack className="flip-face" />
          <div className="flip-face flip-back absolute inset-0">
            <TicketCard ticket={draft} />
          </div>
        </div>
      </div>

      <p className="mt-6 min-h-10 text-center text-sm leading-relaxed" aria-live="polite">
        {flipped ? (
          <>
            <span className={`block font-display text-2xl tracking-wide ${draft.tier === "SSR" ? "gold-text" : ""}`}>
              {TIER_NAME[draft.tier]}
            </span>
            <span className="mt-1 block">{TIER_LINE[draft.tier]}</span>
            <br />
            <span className="text-xs text-muted">
              判定：{judgement.name} · 冷靜期 {draft.cooldownDays} 天
            </span>
          </>
        ) : (
          <span className="text-muted">翻牌中⋯</span>
        )}
      </p>

      <div className="mt-6 w-full border-t border-line pt-6">
        <PhotoPicker id="ticket-photo" photo={draft.photo} onChange={onPhotoChange} compact />
      </div>

      <div className="mt-8 flex w-full items-center justify-between">
        <button type="button" onClick={onClose} className="text-xs text-muted hover:text-paper">
          再想想
        </button>
        <button
          type="button"
          disabled={!flipped || saving}
          onClick={async () => {
            setSaving(true);
            try {
              await onConfirm();
            } finally {
              setSaving(false);
            }
          }}
          className="border-b-2 border-accent px-1 pb-1 text-sm transition-colors hover:text-accent disabled:opacity-50"
        >
          {saving ? "寄放中⋯" : "放進寄物櫃"}
        </button>
      </div>
    </div>
  );
}
