// /wish 前後端共用的型別與常數

/* ── 四個分析維度（各自 0–100，不需加總 100） ── */
export type Dim = "necessity" | "utility" | "value" | "comfort";
export const DIM_ORDER: Dim[] = ["necessity", "utility", "value", "comfort"];
export const DIM_LABEL: Record<Dim, { zh: string; en: string; desc: string }> = {
  necessity: { zh: "需求性", en: "NECESSITY", desc: "不買會不會有實質損失" },
  utility: { zh: "實用性", en: "UTILITY", desc: "買了會不會常用、好不好用" },
  value: { zh: "划算", en: "VALUE", desc: "價格相對使用次數與預算值不值得" },
  comfort: { zh: "情緒安慰", en: "COMFORT", desc: "帶來的心理價值" },
};
export type DimScores = Record<Dim, number>;

/* ── 判定類型與寄物單等級 ── */
export type Tier = "SSR" | "SR" | "R" | "N";
export type Advice = "buy" | "hold" | "let_go";

export const JUDGEMENTS = {
  essential: { name: "必要裝備", tier: "SSR", advice: "buy", rule: "需求性 ≥ 70 且實用性 ≥ 65" },
  investment: { name: "值得的投資", tier: "SR", advice: "buy", rule: "實用性 ≥ 65、划算 ≥ 60 且需求性 ≥ 40" },
  nice_to_have: { name: "有更好，沒有也行", tier: "R", advice: "hold", rule: "實用性 ≥ 60，但需求性不夠" },
  treat: { name: "療癒小確幸", tier: "R", advice: "hold", rule: "情緒安慰 ≥ 65、划算 ≥ 60，且有實際的情緒需求（需求性 ≥ 30）" },
  pricey_comfort: { name: "昂貴的安慰", tier: "N", advice: "hold", rule: "情緒安慰 ≥ 50，但划算 < 50" },
  impulse: { name: "一時心動", tier: "N", advice: "let_go", rule: "以上都不符合，例如只是覺得可愛、好看、想要" },
} as const satisfies Record<string, { name: string; tier: Tier; advice: Advice; rule: string }>;
export type JudgementType = keyof typeof JUDGEMENTS;
export const JUDGEMENT_TYPES = Object.keys(JUDGEMENTS) as JudgementType[];

/** 依分數決定判定類型（伺服器用來校正 AI 的選擇，確保分數與判定一致） */
export function deriveJudgementType(s: DimScores): JudgementType {
  if (s.necessity >= 70 && s.utility >= 65) return "essential";
  if (s.utility >= 65 && s.value >= 60 && s.necessity >= 40) return "investment";
  if (s.utility >= 60) return "nice_to_have";
  if (s.comfort >= 65 && s.value >= 60 && s.necessity >= 30) return "treat";
  if (s.comfort >= 50 && s.value < 50) return "pricey_comfort";
  return "impulse";
}

/** 寄物單等級給使用者看的名稱（SSR / SR / R / N 只是內部分級） */
export const TIER_NAME: Record<Tier, string> = {
  SSR: "還在等什麼？",
  SR: "值得帶回家",
  R: "再想想吧",
  N: "先放手吧",
};

/** 各建議對應的冷靜期天數範圍 */
export const COOLDOWN_RANGE: Record<Advice, [number, number]> = {
  buy: [0, 3],
  hold: [3, 14],
  let_go: [14, 30],
};

export const ADVICE_LABEL: Record<Advice, string> = {
  buy: "建議買",
  hold: "寄放觀察",
  let_go: "建議放手",
};

/* ── 商品分類（沒有照片時用對應的線條圖示） ── */
export const CATEGORIES = {
  tech: "3C",
  fashion: "服飾",
  pet: "寵物",
  home: "居家",
  beauty: "美妝保養",
  food: "食品",
  hobby: "娛樂收藏",
  other: "其他",
} as const;
export type Category = keyof typeof CATEGORIES;
export const CATEGORY_KEYS = Object.keys(CATEGORIES) as Category[];

/* ── 模型（依 2026-11 OpenAI 官方定價估算） ── */
export const MODELS = [
  // perRun：以一次約 5 輪對話（輸入約 13k、輸出約 2.5k tokens）估算
  { id: "gpt-6-luna", label: "GPT-6 Luna", note: "最省錢・推薦", perRun: "0.003" },
  { id: "gpt-5.6-luna", label: "GPT-5.6 Luna", note: "平衡", perRun: "0.006" },
  { id: "gpt-5.4-mini", label: "GPT-5.4 mini", note: "較聰明", perRun: "0.02" },
] as const;
export type ModelId = (typeof MODELS)[number]["id"];
export const DEFAULT_MODEL: ModelId = "gpt-6-luna";
export function isModelId(value: unknown): value is ModelId {
  return MODELS.some((m) => m.id === value);
}

/* ── 對話 ── */
export const MIN_QUESTIONS = 2;
export const MAX_QUESTIONS = 5;

export interface ChatMessage {
  role: "assistant" | "user";
  content: string;
}

export interface WishRequest {
  name: string;
  price: number;
  reason: string;
  model?: string;
  budget?: number | null;
  history: ChatMessage[];
  finish?: boolean;
}

export interface Judgement {
  type: JudgementType;
  category: Category;
  scores: DimScores;
  headline: string;
  analysis: string;
  signals: { dim: Dim; text: string }[];
  advice: string;
  cooldown_days: number;
  uses_per_month: number;
  lifespan_months: number;
}

export type WishResponse =
  | { action: "ask"; reply: string; question: string; quick_replies: string[] }
  | { action: "conclude"; reply: string; judgement: Judgement };

/* ── 瀏覽器端儲存 ── */
export const SETTINGS_STORAGE_KEY = "costing-lab:openai-settings";
export const KEY_HEADER = "x-openai-key";
