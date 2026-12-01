import { KEY_HEADER, checkKeyFormat } from "@/lib/wish";

// 驗證 OpenAI API Key：用列出模型的 API 測試（不會產生費用）。
// 金鑰只用在這一次請求，不儲存、不記錄。
export async function POST(request: Request) {
  const apiKey = request.headers.get(KEY_HEADER)?.trim() ?? "";
  const formatError = checkKeyFormat(apiKey) ?? (apiKey ? null : "請先填入 API Key。");
  if (formatError) return Response.json({ status: "invalid", message: formatError });

  try {
    const res = await fetch("https://api.openai.com/v1/models", {
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(10_000),
    });
    if (res.ok) return Response.json({ status: "valid" });
    if (res.status === 401) {
      return Response.json({ status: "invalid", message: "OpenAI 回報這把金鑰無效，可能打錯、已被刪除或停用。" });
    }
    if (res.status === 403) {
      return Response.json({ status: "invalid", message: "這把金鑰沒有權限使用 API，請確認金鑰的權限設定。" });
    }
    return Response.json({ status: "unknown", message: "暫時無法向 OpenAI 確認金鑰，先幫你存起來。" });
  } catch {
    return Response.json({ status: "unknown", message: "暫時連不上 OpenAI，無法確認金鑰，先幫你存起來。" });
  }
}
