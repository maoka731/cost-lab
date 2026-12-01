"use client";

// 估價紀錄：每次估價櫃檯給出結果就存一筆，不論有沒有開寄物單。
// 和寄物單一樣存在瀏覽器的 IndexedDB（demo 用）。

import { useSyncExternalStore } from "react";
import { tx } from "@/lib/db";
import type { Judgement } from "@/lib/wish";

export interface Appraisal {
  id: string;
  createdAt: string;
  name: string;
  price: number;
  reason: string;
  photo: string | null;
  judgement: Judgement;
  /** 有開寄物單的話，記下是哪一張 */
  ticketId: string | null;
}

/* ── 記憶體快取 + 訂閱 ── */
let cache: Appraisal[] | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const sort = (list: Appraisal[]) => [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

let pending: Promise<Appraisal[]> | null = null;

/** 讀取全部資料到快取（只讀一次）；寫入前也會先確保載入完成，避免快取只剩新的一筆 */
function ensureLoaded(): Promise<Appraisal[]> {
  if (cache) return Promise.resolve(cache);
  pending ??= tx<Appraisal[]>("appraisals", "readonly", (s) => s.getAll())
    .then((list) => {
      cache = sort(list);
      return cache;
    })
    .catch(() => {
      cache = [];
      return cache;
    })
    .finally(() => {
      pending = null;
      emit();
    });
  return pending;
}

function load() {
  void ensureLoaded();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  load();
  return () => listeners.delete(listener);
}

/** 所有估價紀錄（新到舊）；尚未載入完成時為 null */
export function useAppraisals() {
  return useSyncExternalStore(
    subscribe,
    () => cache,
    () => null,
  );
}

async function put(appraisal: Appraisal) {
  const list = await ensureLoaded();
  await tx("appraisals", "readwrite", (s) => s.put(appraisal));
  cache = sort([...list.filter((a) => a.id !== appraisal.id), appraisal]);
  emit();
}

export async function saveAppraisal(input: Omit<Appraisal, "id" | "createdAt" | "ticketId">): Promise<Appraisal> {
  const appraisal: Appraisal = { ...input, id: crypto.randomUUID(), createdAt: new Date().toISOString(), ticketId: null };
  await put(appraisal);
  return appraisal;
}

/** 開了寄物單之後，把寄物單 id 記到估價紀錄上 */
export async function linkTicket(appraisalId: string, ticketId: string, photo: string | null) {
  const current = (await ensureLoaded()).find((a) => a.id === appraisalId);
  if (!current) return;
  await put({ ...current, ticketId, photo: photo ?? current.photo });
}

export async function deleteAppraisal(id: string) {
  const list = await ensureLoaded();
  await tx("appraisals", "readwrite", (s) => s.delete(id));
  cache = list.filter((a) => a.id !== id);
  emit();
}
