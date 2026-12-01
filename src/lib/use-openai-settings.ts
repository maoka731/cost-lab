"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { DEFAULT_MODEL, SETTINGS_STORAGE_KEY, isModelId, type ModelId } from "@/lib/wish";

export interface OpenAISettings {
  apiKey: string;
  model: ModelId;
  /** 每月規劃零用錢（新台幣），未填為 null */
  monthlyBudget: number | null;
}

const CHANGE_EVENT = "costing-lab:storage-change";

/**
 * 清掉金鑰裡的空白、換行、全形字與看不見的字元（例如從網頁或文件複製時夾帶的零寬空格）。
 * HTTP header 只能放 ASCII，夾到這些字元時瀏覽器會在送出前直接失敗。
 */
export function cleanApiKey(key: string) {
  return key.replace(/[^\x21-\x7E]/g, "");
}

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

function writeLocal(key: string, value: string | null) {
  if (value === null) localStorage.removeItem(key);
  else localStorage.setItem(key, value);
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** 讀寫一個 localStorage 字串；伺服器端與首次 hydration 時為 null */
function useLocalString(key: string) {
  return useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(key),
    () => null,
  );
}

// BYOK 設定只存在使用者自己的瀏覽器（localStorage），不會存到伺服器
export function useOpenAISettings() {
  const raw = useLocalString(SETTINGS_STORAGE_KEY);

  const settings = useMemo<OpenAISettings>(() => {
    try {
      const parsed = raw ? JSON.parse(raw) : {};
      const budget = Number(parsed.monthlyBudget);
      return {
        apiKey: typeof parsed.apiKey === "string" ? cleanApiKey(parsed.apiKey) : "",
        // 舊版存的模型若已不在選單中，改回預設
        model: isModelId(parsed.model) ? parsed.model : DEFAULT_MODEL,
        monthlyBudget: Number.isFinite(budget) && budget > 0 ? budget : null,
      };
    } catch {
      return { apiKey: "", model: DEFAULT_MODEL, monthlyBudget: null };
    }
  }, [raw]);

  const save = useCallback((next: OpenAISettings) => {
    writeLocal(SETTINGS_STORAGE_KEY, JSON.stringify({ ...next, apiKey: cleanApiKey(next.apiKey) }));
  }, []);

  const clearKey = useCallback(() => {
    writeLocal(SETTINGS_STORAGE_KEY, JSON.stringify({ ...settings, apiKey: "" }));
  }, [settings]);

  return { settings, save, clearKey };
}
