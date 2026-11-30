"use client";

// 寄物單（demo）：存在瀏覽器的 IndexedDB，照片壓縮成 JPEG data URL 一起存。
// 之後接上資料庫時，只要替換這個檔案的讀寫函式即可。

import { useSyncExternalStore } from "react";
import { JUDGEMENTS, type Category, type DimScores, type JudgementType, type Tier } from "@/lib/wish";


export type TicketStatus = "holding" | "bought" | "released";

export interface Ticket {
  id: string;
  no: number;
  createdAt: string;
  dueAt: string;
  name: string;
  price: number;
  photo: string | null;
  category: Category;
  type: JudgementType;
  tier: Tier;
  scores: DimScores;
  headline: string;
  cooldownDays: number;
  usesPerMonth: number;
  lifespanMonths: number;
  status: TicketStatus;
  decidedAt: string | null;
  /** 已移出寄物櫃（不顯示卡片，但金額保留在統計裡） */
  archived?: boolean;
}

const DB_NAME = "costing-lab";
const STORE = "tickets";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore(STORE, { keyPath: "id" });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const req = run(db.transaction(STORE, mode).objectStore(STORE));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

/* ── 記憶體快取 + 訂閱，讓元件用 useSyncExternalStore 讀取 ── */
let cache: Ticket[] | null = null;
let loading = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function sortTickets(list: Ticket[]) {
  return [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

function load() {
  if (loading || cache) return;
  loading = true;
  tx<Ticket[]>("readonly", (s) => s.getAll())
    .then((list) => {
      cache = sortTickets(list);
    })
    .catch(() => {
      cache = [];
    })
    .finally(() => {
      loading = false;
      emit();
    });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  load();
  return () => listeners.delete(listener);
}

/** 所有寄物單（新到舊）；尚未載入完成時為 null */
export function useTickets() {
  return useSyncExternalStore(
    subscribe,
    () => cache,
    () => null,
  );
}

async function put(ticket: Ticket) {
  await tx("readwrite", (s) => s.put(ticket));
  cache = sortTickets([...(cache ?? []).filter((t) => t.id !== ticket.id), ticket]);
  emit();
}

export async function createTicket(
  input: Omit<Ticket, "id" | "no" | "createdAt" | "dueAt" | "tier" | "status" | "decidedAt">,
): Promise<Ticket> {
  const now = new Date();
  const due = new Date(now);
  due.setDate(due.getDate() + input.cooldownDays);
  const no = Math.max(0, ...(cache ?? []).map((t) => t.no)) + 1;
  const ticket: Ticket = {
    ...input,
    id: crypto.randomUUID(),
    no,
    createdAt: now.toISOString(),
    dueAt: due.toISOString(),
    tier: JUDGEMENTS[input.type].tier,
    status: "holding",
    decidedAt: null,
  };
  await put(ticket);
  return ticket;
}

export async function decideTicket(ticket: Ticket, status: Exclude<TicketStatus, "holding">) {
  await put({ ...ticket, status, decidedAt: new Date().toISOString() });
}

/**
 * 移出寄物櫃：卡片不再顯示，但統計保留。
 * 寄放中直接移出 = 放手（算進「阻止的衝動購物」）。
 */
export async function archiveTicket(ticket: Ticket) {
  const decided = ticket.status === "holding"
    ? { status: "released" as const, decidedAt: new Date().toISOString() }
    : {};
  await put({ ...ticket, ...decided, archived: true });
}

/* ── Dashboard 統計 ── */

/** 一筆寄物單最後算在哪一類 */
export type SpendKind = "wise" | "impulse" | "blocked";

export function spendKind(t: Ticket): SpendKind | null {
  if (t.status === "released") return "blocked";
  if (t.status === "bought") return JUDGEMENTS[t.type].advice === "buy" ? "wise" : "impulse";
  return null;
}

export const monthKey = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

export interface MonthStats {
  key: string;
  wise: { amount: number; count: number };
  impulse: { amount: number; count: number };
  blocked: { amount: number; count: number };
  /** 欲望金額：當月寄放的所有東西（依寄放日期），不論之後買了、放手或移出櫃子 */
  desire: { amount: number; count: number };
  /** 當月寄放、目前還在冷靜中的部分 */
  cooling: { amount: number; count: number };
}

export function statsByMonth(tickets: Ticket[], keys: string[]): MonthStats[] {
  const empty = () => ({ amount: 0, count: 0 });
  const map = new Map<string, MonthStats>(
    keys.map((k) => [k, { key: k, wise: empty(), impulse: empty(), blocked: empty(), desire: empty(), cooling: empty() }]),
  );
  for (const t of tickets) {
    const created = map.get(monthKey(t.createdAt));
    if (created) {
      created.desire.amount += t.price;
      created.desire.count += 1;
      if (t.status === "holding") {
        created.cooling.amount += t.price;
        created.cooling.count += 1;
      }
    }
    const kind = spendKind(t);
    if (!kind || !t.decidedAt) continue;
    const m = map.get(monthKey(t.decidedAt));
    if (!m) continue;
    m[kind].amount += t.price;
    m[kind].count += 1;
  }
  return keys.map((k) => map.get(k)!);
}

/** 從某個月份往回推 n 個月的 key（含當月，舊到新） */
export function recentMonths(fromKey: string, n: number) {
  const [y, m] = fromKey.split("-").map(Number);
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(y, m - 1 - (n - 1 - i), 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  });
}

export function isDue(ticket: Ticket, now = Date.now()) {
  return ticket.status === "holding" && new Date(ticket.dueAt).getTime() <= now;
}

/** 把使用者上傳的照片縮到最長邊 720px、轉成 JPEG，避免塞爆瀏覽器儲存空間 */
export async function compressPhoto(file: File, maxSide = 720): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.82);
}
