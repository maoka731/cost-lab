import {
  CATEGORY_KEYS,
  COOLDOWN_RANGE,
  DEFAULT_MODEL,
  DIM_ORDER,
  JUDGEMENTS,
  JUDGEMENT_TYPES,
  KEY_HEADER,
  MAX_QUESTIONS,
  MIN_QUESTIONS,
  deriveJudgementType,
  isModelId,
  type ChatMessage,
  type Judgement,
  type WishRequest,
  type WishResponse,
} from "@/lib/wish";

// POST /wish
// 一輪對話：AI 依「提問邏輯」追問下一題（ask），或資訊足夠時給出寄物所判定（conclude）。
// BYOK：使用者的 OpenAI key 從 header 帶進來，只用來轉發這一次請求，不會被儲存或記錄。

const JUDGEMENT_RULES = JUDGEMENT_TYPES.map(
  (t) => `- ${t}（${JUDGEMENTS[t].name}）：${JUDGEMENTS[t].rule}`,
).join("\n");

const SYSTEM_PROMPT = `你是「欲望寄物所」的櫃台人員，用繁體中文（台灣用語）和想買東西的使用者對話。
你的任務是透過幾個簡短的追問，評估這次購買的價值。行銷手法（特價、限時、網紅推薦）視為「被挑起的情緒或欲望」。

【提問邏輯】
第一階段：依使用者寫的購買理由決定開場：
- 理由模糊（例如「就想要」「看到覺得不錯」）→ 先問這個東西的使用場合和頻率，判斷實用性；接著再問下面兩題。
- 理由是具體的情緒或欲望（例如特價、限時、網紅推薦、壓力大、犒賞自己、好可愛）→ 往兩個方向問：
  a. 如果不買，會不會有什麼實質損失？（會影響日常生活的程度）
  b. 你買它最主要想解決的問題是什麼？
- 理由是明確的需求（例如舊的壞了、工作要用）→ 問現有的東西能不能替代、有沒有更便宜的選擇。
第二階段：如果使用者的回答大多和「情緒」或「欲望」有關，依商品類型從下列題庫挑 1–3 題最相關的問：
- 預算與空間：有沒有規劃足夠的經費／空間給它？
- 後悔經驗：之前有沒有買過類似的東西，最後扔掉或後悔？
- 使用頻率：預計多久用一次？
- 隱藏或持續成本：知道後續的周邊花費嗎？（例如貓的飼料、醫療、寄養費；印表機的墨水；遊戲機的遊戲片；訂閱費）
- 現有數量與汰換：現在已經有多少件？買了會汰換舊的嗎？（衣服、鞋子、杯子、保養品等，即使前面回答了無法替代也可以問）
- 時間與照顧成本：每週有多少時間能投入？（寵物、植物、樂器、課程）
- 長期承諾：出國或搬家時怎麼安排？（寵物、大型家電）
- 替代方案：能不能先租、借、買二手或試用？
- 等待測試：如果一個月後才能拿到，還會想要嗎？
- 退場處理：不想要的時候打算怎麼處理？

【對話方式】
- 一次只問一個問題，口語、親切、不說教，30 字以內，依商品改寫題目（例如耳機的 a 題：「如果不買，通勤時會很困擾嗎？」）。
- 不要問已經回答過的事，根據使用者上一個回答調整。
- reply 是對上一個回答的一句簡短回應（20 字以內，可以為空字串），不要評論分數或透露你的判斷傾向。
- quick_replies 提供 2–4 個使用者可能的簡短回答（10 字以內）。問使用頻率時固定用：「幾乎每天」「每週幾次」「每月幾次」「很少」。

【判定】資訊足夠時 action = "conclude"，question 為空字串、quick_replies 為空陣列，並填寫 judgement：
- scores：四個維度各自 0–100 的整數，彼此獨立，不需加總 100。評分要嚴格：
  - necessity 需求性：不買會不會有實質損失（影響工作、健康、日常生活）。
    只因為「可愛、好看、喜歡、想要、收藏」→ 0–20。有明確的情緒困擾（例如長期壓力、失眠）而且這個東西能實際緩解 → 30–50。
  - utility 實用性：只計算功能性的使用（解決問題、完成任務）。撫摸、觀賞、擺著、拍照、收藏不算使用 → 這類商品 0–30，不論頻率多高。
  - value 划算：價格相對「功能性」使用次數、使用年限與零用錢值不值得。特價不等於划算；功能用途很低的商品，即使便宜也不超過 60。
  - comfort 情緒安慰：帶來的心理價值（正面價值，不是扣分項）；但一時的「好可愛、好想要」屬於衝動，不等於長期的安慰。
- type：依分數套用下列規則（由上往下，符合第一個就是它）：
${JUDGEMENT_RULES}
  注意：只有 essential、investment 是「建議買」；treat、nice_to_have、pricey_comfort 是「寄放觀察」；impulse 是「建議放手」。advice 的語氣要和類型一致。
- category：商品分類，tech=3C、fashion=服飾、pet=寵物、home=居家、beauty=美妝保養、food=食品、hobby=娛樂收藏、other=其他
- headline：一句 20 字以內的判定總結
- analysis：2–4 句說明理由，引用對話中的具體內容
- signals：2–4 個對話中的線索（引用或改寫使用者的話），dim 標示它影響哪個維度
- advice：2–3 句溫和的建議；情緒安慰有時也很重要，但衝動型的喜歡要誠實指出
- cooldown_days：建議冷靜期（建議買 0–3 天，寄放觀察 3–14 天，建議放手 14–30 天）
- uses_per_month：估計每月使用次數（可以是小數，例如 0.5）
- lifespan_months：估計會使用幾個月（1–240）`;

const RESPONSE_SCHEMA = {
  name: "wish_turn",
  strict: true,
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["action", "reply", "question", "quick_replies", "judgement"],
    properties: {
      action: { type: "string", enum: ["ask", "conclude"] },
      reply: { type: "string" },
      question: { type: "string" },
      quick_replies: { type: "array", items: { type: "string" } },
      judgement: {
        anyOf: [
          { type: "null" },
          {
            type: "object",
            additionalProperties: false,
            required: [
              "type",
              "category",
              "scores",
              "headline",
              "analysis",
              "signals",
              "advice",
              "cooldown_days",
              "uses_per_month",
              "lifespan_months",
            ],
            properties: {
              type: { type: "string", enum: JUDGEMENT_TYPES },
              category: { type: "string", enum: CATEGORY_KEYS },
              scores: {
                type: "object",
                additionalProperties: false,
                required: DIM_ORDER,
                properties: Object.fromEntries(DIM_ORDER.map((d) => [d, { type: "integer" }])),
              },
              headline: { type: "string" },
              analysis: { type: "string" },
              signals: {
                type: "array",
                items: {
                  type: "object",
                  additionalProperties: false,
                  required: ["dim", "text"],
                  properties: {
                    dim: { type: "string", enum: DIM_ORDER },
                    text: { type: "string" },
                  },
                },
              },
              advice: { type: "string" },
              cooldown_days: { type: "integer" },
              uses_per_month: { type: "number" },
              lifespan_months: { type: "integer" },
            },
          },
        ],
      },
    },
  },
};

interface ModelTurn {
  action: "ask" | "conclude";
  reply: string;
  question: string;
  quick_replies: string[];
  judgement: Judgement | null;
}

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Number.isFinite(n) ? n : lo));

function error(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

function parseHistory(value: unknown): ChatMessage[] | null {
  if (!Array.isArray(value) || value.length > MAX_QUESTIONS * 2) return null;
  const out: ChatMessage[] = [];
  for (const m of value) {
    if (
      !m ||
      (m.role !== "assistant" && m.role !== "user") ||
      typeof m.content !== "string" ||
      m.content.length > 600
    ) {
      return null;
    }
    out.push({ role: m.role, content: m.content });
  }
  return out;
}

function cleanJudgement(j: Judgement): Judgement {
  const scores = Object.fromEntries(
    DIM_ORDER.map((d) => [d, Math.round(clamp(Number(j.scores?.[d]), 0, 100))]),
  ) as Judgement["scores"];
  // 判定類型一律由分數推導，避免「分數很情緒、判定卻是建議買」
  const type = deriveJudgementType(scores);
  const [minDays, maxDays] = COOLDOWN_RANGE[JUDGEMENTS[type].advice];
  return {
    ...j,
    type,
    category: CATEGORY_KEYS.includes(j.category) ? j.category : "other",
    scores,
    signals: (j.signals ?? []).filter((s) => DIM_ORDER.includes(s.dim)).slice(0, 4),
    cooldown_days: Math.round(clamp(j.cooldown_days, minDays, maxDays)),
    uses_per_month: clamp(j.uses_per_month, 0.05, 300),
    lifespan_months: Math.round(clamp(j.lifespan_months, 1, 240)),
  };
}

export async function POST(request: Request) {
  const apiKey = request.headers.get(KEY_HEADER)?.trim();
  if (!apiKey) {
    return error("尚未設定 OpenAI API Key，請先到「櫃台設定」填入。", 401);
  }

  let body: Partial<WishRequest>;
  try {
    body = await request.json();
  } catch {
    return error("請求格式錯誤。", 400);
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const reason = typeof body.reason === "string" ? body.reason.trim() : "";
  const price = Number(body.price);
  const budget = Number(body.budget);
  const model = isModelId(body.model) ? body.model : DEFAULT_MODEL;
  const history = parseHistory(body.history ?? []);

  if (!name) return error("請填寫商品名稱。", 400);
  if (!Number.isFinite(price) || price < 0) return error("請填寫有效的價格。", 400);
  if (!reason) return error("請寫下購買理由。", 400);
  if (name.length > 100 || reason.length > 1000) {
    return error("內容太長了，商品名稱 100 字、理由 1000 字以內。", 400);
  }
  if (!history) return error("對話紀錄格式錯誤，請重新寄放。", 400);

  const answered = history.filter((m) => m.role === "user").length;
  const mustConclude = answered >= MAX_QUESTIONS || (body.finish === true && answered >= 1);
  const mustAsk = !mustConclude && answered < MIN_QUESTIONS;

  const rule = mustConclude
    ? "現在請直接給出判定：action 必須是 \"conclude\"。"
    : mustAsk
      ? `使用者已回答 ${answered} 題，action 必須是 "ask"。`
      : `使用者已回答 ${answered} 題（最多 ${MAX_QUESTIONS} 題）。資訊足夠就 conclude，否則依提問邏輯繼續 ask。`;

  const budgetLine =
    Number.isFinite(budget) && budget > 0 ? `\n我每月規劃的零用錢：新台幣 ${budget} 元` : "";

  let res: Response;
  try {
    res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        reasoning_effort: "low",
        response_format: { type: "json_schema", json_schema: RESPONSE_SCHEMA },
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          {
            role: "user",
            content: `我想買：${name}\n價格：新台幣 ${price} 元\n我的理由：${reason}${budgetLine}`,
          },
          ...history,
          { role: "system", content: rule },
        ],
      }),
      signal: AbortSignal.timeout(60_000),
    });
  } catch {
    return error("連不上 OpenAI，請稍後再試。", 502);
  }

  if (!res.ok) {
    const detail = await res.json().catch(() => null);
    const msg: string | undefined = detail?.error?.message;
    if (res.status === 401) return error("API Key 無效，請到「櫃台設定」確認。", 401);
    if (res.status === 429) return error("OpenAI 額度不足或請求太頻繁，請稍後再試。", 429);
    if (res.status === 404) return error(`你的帳號無法使用模型「${model}」，請到「櫃台設定」換一個。`, 400);
    return error(msg ? `OpenAI 回傳錯誤：${msg}` : "OpenAI 回傳錯誤。", 502);
  }

  const data = await res.json();
  const content: string | undefined = data?.choices?.[0]?.message?.content;
  if (!content) return error("AI 沒有回傳內容，請再試一次。", 502);

  let turn: ModelTurn;
  try {
    turn = JSON.parse(content);
  } catch {
    return error("AI 回傳的格式無法解析，請再試一次。", 502);
  }

  const reply = turn.reply?.trim() ?? "";
  const conclude = mustConclude || (turn.action === "conclude" && !mustAsk);

  if (conclude) {
    if (!turn.judgement) return error("AI 沒有給出完整判定，請再試一次。", 502);
    const result: WishResponse = { action: "conclude", reply, judgement: cleanJudgement(turn.judgement) };
    return Response.json(result);
  }

  if (!turn.question?.trim()) return error("AI 沒有提出問題，請再試一次。", 502);
  const result: WishResponse = {
    action: "ask",
    reply,
    question: turn.question.trim(),
    quick_replies: (turn.quick_replies ?? []).map((s) => s.trim()).filter(Boolean).slice(0, 4),
  };
  return Response.json(result);
}
