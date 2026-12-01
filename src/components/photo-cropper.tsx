"use client";

import { useEffect, useRef, useState } from "react";

// 照片裁切：拖曳移動、拉桿／滾輪縮放、選擇比例，輸出壓縮後的 JPEG data URL

type RatioId = "original" | "1:1" | "4:3" | "3:4";
const RATIOS: { id: RatioId; label: string }[] = [
  { id: "original", label: "原比例" },
  { id: "1:1", label: "1:1" },
  { id: "4:3", label: "4:3" },
  { id: "3:4", label: "3:4" },
];
const MAX_ZOOM = 4;
const OUTPUT_MAX_SIDE = 720;

interface Props {
  open: boolean;
  src: string | null;
  onCancel: () => void;
  onDone: (photo: string) => void;
}

export function PhotoCropper({ open, src, onCancel, onDone }: Props) {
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
        // 不讓關閉事件傳到外層的寄物單視窗
        e.stopPropagation();
        if (e.target === e.currentTarget) onCancel();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
      aria-labelledby="cropper-title"
      className="m-auto max-h-[100dvh] w-full max-w-lg overflow-y-auto border outline-none border-line bg-ink-deep p-0 text-paper backdrop:bg-black/70"
    >
      {open && src && <CropperBody key={src} src={src} onCancel={onCancel} onDone={onDone} />}
    </dialog>
  );
}

function CropperBody({ src, onCancel, onDone }: { src: string; onCancel: () => void; onDone: (photo: string) => void }) {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [ratioId, setRatioId] = useState<RatioId>("original");
  const [zoom, setZoom] = useState(1);
  // 視窗中心點（圖片像素座標）
  const [center, setCenter] = useState<{ u: number; v: number } | null>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);

  useEffect(() => {
    const el = new Image();
    el.onload = () => {
      setImg(el);
      setCenter({ u: el.naturalWidth / 2, v: el.naturalHeight / 2 });
    };
    el.src = src;
  }, [src]);

  if (!img || !center) {
    return <p className="px-6 py-16 text-center text-sm text-muted">讀取照片中⋯</p>;
  }

  const W = img.naturalWidth;
  const H = img.naturalHeight;
  const ratio = ratioId === "original" ? W / H : ratioId === "1:1" ? 1 : ratioId === "4:3" ? 4 / 3 : 3 / 4;

  // 可見範圍（圖片像素）：縮放 1 時剛好填滿裁切框
  const baseW = W / H > ratio ? H * ratio : W;
  const visW = baseW / zoom;
  const visH = visW / ratio;
  const clamp = (c: { u: number; v: number }) => ({
    u: Math.min(W - visW / 2, Math.max(visW / 2, c.u)),
    v: Math.min(H - visH / 2, Math.max(visH / 2, c.v)),
  });
  const c = clamp(center);

  function pan(dxScreen: number, dyScreen: number) {
    const frameW = frameRef.current?.clientWidth ?? 1;
    const k = visW / frameW;
    setCenter(clamp({ u: c.u - dxScreen * k, v: c.v - dyScreen * k }));
  }

  function setZoomClamped(z: number) {
    setZoom(Math.min(MAX_ZOOM, Math.max(1, z)));
  }

  function exportCrop() {
    const sx = c.u - visW / 2;
    const sy = c.v - visH / 2;
    const scale = Math.min(1, OUTPUT_MAX_SIDE / Math.max(visW, visH));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(visW * scale);
    canvas.height = Math.round(visH * scale);
    canvas.getContext("2d")!.drawImage(img!, sx, sy, visW, visH, 0, 0, canvas.width, canvas.height);
    onDone(canvas.toDataURL("image/jpeg", 0.82));
  }

  const unchanged = ratioId === "original" && zoom === 1;

  return (
    <div className="px-5 py-6 sm:px-7">
      <p className="font-display text-[11px] tracking-[0.3em] text-muted uppercase">Crop photo</p>
      <h2 id="cropper-title" className="mt-1 font-display text-xl tracking-[0.15em]">
        調整照片
      </h2>
      <p className="mt-2 text-xs leading-6 text-muted">拖曳照片調整位置，用拉桿或滾輪放大。</p>

      {/* 裁切框 */}
      <div className="mt-5 grid place-items-center bg-black/40 p-3">
        <div
          ref={frameRef}
          className="relative max-h-[50dvh] w-full cursor-grab touch-none overflow-hidden outline outline-1 outline-paper select-none active:cursor-grabbing"
          style={{ aspectRatio: String(ratio), maxWidth: `calc(50dvh * ${ratio})` }}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d || d.id !== e.pointerId) return;
            pan(e.clientX - d.x, e.clientY - d.y);
            drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
          }}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
          onWheel={(e) => setZoomClamped(zoom * (e.deltaY < 0 ? 1.08 : 1 / 1.08))}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- 使用者上傳的 data URL */}
          <img
            src={src}
            alt="裁切中的商品照片"
            draggable={false}
            className="pointer-events-none absolute max-w-none"
            style={{
              width: `${(W / visW) * 100}%`,
              left: `${(0.5 - c.u / visW) * 100}%`,
              top: `${(0.5 - c.v / visH) * 100}%`,
            }}
          />
          {/* 三分線 */}
          <div aria-hidden className="pointer-events-none absolute inset-0">
            <span className="absolute inset-y-0 left-1/3 w-px bg-paper/30" />
            <span className="absolute inset-y-0 left-2/3 w-px bg-paper/30" />
            <span className="absolute inset-x-0 top-1/3 h-px bg-paper/30" />
            <span className="absolute inset-x-0 top-2/3 h-px bg-paper/30" />
          </div>
        </div>
      </div>

      {/* 比例 */}
      <fieldset className="mt-5">
        <legend className="text-xs text-muted">裁切比例</legend>
        <div className="mt-2 grid grid-cols-4 border border-line">
          {RATIOS.map((r, i) => (
            <label
              key={r.id}
              className={`cursor-pointer py-2 text-center font-display text-xs tracking-[0.1em] transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-paper ${
                i > 0 ? "border-l border-line" : ""
              } ${ratioId === r.id ? "bg-paper text-ink" : "hover:bg-paper/10"}`}
            >
              <input
                type="radio"
                name="crop-ratio"
                value={r.id}
                checked={ratioId === r.id}
                onChange={() => setRatioId(r.id)}
                className="sr-only"
              />
              {r.label}
            </label>
          ))}
        </div>
      </fieldset>

      {/* 縮放 */}
      <div className="mt-5 flex items-center gap-3">
        <label htmlFor="crop-zoom" className="shrink-0 text-xs text-muted">
          縮放
        </label>
        <button type="button" aria-label="縮小" onClick={() => setZoomClamped(zoom - 0.25)} className="grid size-8 shrink-0 place-items-center border border-line hover:border-paper">
          −
        </button>
        <input
          id="crop-zoom"
          type="range"
          min={1}
          max={MAX_ZOOM}
          step={0.01}
          value={zoom}
          onChange={(e) => setZoomClamped(Number(e.target.value))}
          className="w-full accent-accent"
        />
        <button type="button" aria-label="放大" onClick={() => setZoomClamped(zoom + 0.25)} className="grid size-8 shrink-0 place-items-center border border-line hover:border-paper">
          ＋
        </button>
      </div>

      <div className="mt-7 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            setRatioId("original");
            setZoom(1);
            setCenter({ u: W / 2, v: H / 2 });
          }}
          disabled={unchanged}
          className="text-xs text-muted underline-offset-4 hover:text-paper hover:underline disabled:opacity-40 disabled:hover:no-underline"
        >
          重設
        </button>
        <div className="flex gap-2">
          <button type="button" onClick={onCancel} className="border border-line px-4 py-2.5 font-display text-xs tracking-[0.15em] hover:border-paper">
            取消
          </button>
          <button type="button" onClick={exportCrop} className="bg-paper px-5 py-2.5 font-display text-xs tracking-[0.15em] text-ink hover:bg-accent hover:text-paper">
            完成
          </button>
        </div>
      </div>
    </div>
  );
}
