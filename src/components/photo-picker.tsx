"use client";

import { useRef, useState } from "react";
import { IconCamera } from "@/components/illustrations";
import { PhotoCropper } from "@/components/photo-cropper";
import { compressPhoto } from "@/lib/tickets";

// 商品照片：選檔後先開裁切視窗，完成後存成小尺寸 JPEG（data URL）
export function PhotoPicker({
  id,
  photo,
  onChange,
  disabled = false,
  compact = false,
}: {
  id: string;
  photo: string | null;
  onChange: (photo: string | null) => void;
  disabled?: boolean;
  compact?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // 裁切用的原圖（較大尺寸），讓使用者之後可以重新調整
  const [source, setSource] = useState<string | null>(null);
  const [cropping, setCropping] = useState(false);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("請選擇圖片檔。");
      return;
    }
    setBusy(true);
    setError("");
    try {
      setSource(await compressPhoto(file, 1600));
      setCropping(true);
    } catch {
      setError("這張圖片讀不到，換一張試試。");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="flex items-center gap-4">
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept="image/*"
        disabled={disabled}
        className="peer sr-only"
        onChange={(e) => handleFile(e.target.files?.[0])}
      />
      <label
        htmlFor={id}
        className={`grid shrink-0 cursor-pointer place-items-center overflow-hidden border border-dashed border-paper/40 bg-field text-paper/80 transition-colors hover:border-paper hover:text-paper peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-paper ${
          compact ? "size-14" : "size-20"
        } ${disabled ? "pointer-events-none opacity-60" : ""}`}
      >
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element -- 使用者上傳的 data URL
          <img src={photo} alt="商品照片預覽" className="size-full object-contain" />
        ) : (
          <span className="flex flex-col items-center gap-1">
            <IconCamera className="size-6" />
            {!compact && <span className="text-[10px] tracking-[0.15em]">上傳</span>}
          </span>
        )}
        <span className="sr-only">{photo ? "更換商品照片" : "上傳商品照片"}</span>
      </label>
      <div className="text-xs leading-relaxed text-muted">
        {busy ? (
          <p>處理中⋯</p>
        ) : error ? (
          <p className="text-accent">{error}</p>
        ) : photo ? (
          <>
            <p>點圖片可以更換</p>
            {!disabled && (
              <p className="mt-1 flex flex-wrap gap-x-3">
                <button
                  type="button"
                  onClick={() => {
                    if (!source) setSource(photo);
                    setCropping(true);
                  }}
                  className="underline underline-offset-4 hover:text-paper"
                >
                  調整裁切
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSource(null);
                    onChange(null);
                  }}
                  className="underline underline-offset-4 hover:text-paper"
                >
                  移除照片
                </button>
              </p>
            )}
          </>
        ) : (
          <p>
            點框框上傳照片
            <br />
            沒有照片會用分類圖示代替
          </p>
        )}
      </div>

      <PhotoCropper
        open={cropping}
        src={source}
        onCancel={() => setCropping(false)}
        onDone={(cropped) => {
          onChange(cropped);
          setCropping(false);
        }}
      />
    </div>
  );
}
