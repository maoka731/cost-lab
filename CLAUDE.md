@AGENTS.md

# 欲望寄物所 Costing Lab

一個幫人「買東西前冷靜一下」的網站：使用者寫下想買的東西和理由，AI 櫃台人員追問幾題後給出判定（建議買／寄放觀察／建議放手）與冷靜期，再把它「寄放」在寄物櫃裡，到期後決定買或放手，並看每月統計。

## 溝通與工作習慣
- 一律用**繁體中文（台灣用語）**回覆，使用者用英文發問也一樣。
- 改完 UI 一定要檢查響應式：320／375／768／1024／1280／1440 各寬度都不能出現橫向捲動、文字不能太小、版面不能擠壓變形。
- commit 訊息用中文，簡短描述改了什麼（參考 `git log`）。
- 用語統一寫「欲望」，不要寫「慾望」。

## 技術
- Next.js 16（App Router，`cacheComponents`、`partialPrefetching` 開啟）、React 19、TypeScript、Tailwind CSS 4（透過 `@tailwindcss/turbopack`）。
- 這版 Next.js 有破壞性變更，寫程式前先看 `node_modules/next/dist/docs/`（見 AGENTS.md）。
- 指令：`npm run dev`（http://localhost:3000）、`npm run build`、`npm run lint`。
- 原始碼都在 `src/`；路徑別名 `@/` 指向 `src/`。

## 頁面
- `/` 目前**暫時導向** `/locker`（`next.config.ts` 的 `redirects`，要恢復首頁時移除那段）。`src/app/page.tsx` 仍是 create-next-app 範本。
- `/locker` 介紹頁（landing、FAQ）
- `/locker/check-in` 估價櫃檯：填商品、照片（可裁切）、理由 → 與 AI 對話 → 估價分析結果 → 決定要不要開寄物單
- `/locker/my` 我的寄物櫃：寄物單（點卡片看當時的估價分析）、到期決定、每月花費／欲望金額 dashboard、估價紀錄
- 頁面清單集中在 `src/lib/nav.ts`（header 下拉、footer、分頁共用）。

## 重要檔案
- `src/app/wish/route.ts`：`POST /wish`，AI 對話 API。內含 system prompt（提問邏輯、評分規則）與 JSON schema，一輪回傳 `ask`（再追問）或 `conclude`（判定）。
- `src/lib/wish.ts`：前後端共用的型別、模型清單、判定類型（`JUDGEMENTS`）、評分維度（necessity／utility／value／comfort）。不能放伺服器專用的東西。
- `src/lib/db.ts`：瀏覽器 **IndexedDB**（`tickets`、`appraisals` 兩個 store，v2）。
- `src/lib/tickets.ts`：寄物單資料（照片壓成 JPEG data URL 一起存，`analysis` 欄位保存開單時的估價分析）。
- `src/lib/appraisals.ts`：估價紀錄，每次估價完成就存一筆，不論有沒有開寄物單。之後接資料庫只要換這兩個檔案的讀寫函式。
- `src/lib/use-openai-settings.ts`：BYOK 設定（API key、模型、每月零用錢）存在 **localStorage**。
- `src/components/`：各頁元件（`desire-locker`、`counter-desk`、`interview`、`ticket-*`、`my-locker*`、`charts`、`photo-cropper` 等）。

## 資料與金鑰（BYOK）
- 沒有後端資料庫，所有使用者資料都在使用者自己的瀏覽器。
- OpenAI API key 由使用者在設定抽屜輸入，存在 localStorage，呼叫 `/wish` 時從 header 帶上；伺服器只轉發該次請求，**不儲存、不記錄**。不要改成把 key 存到伺服器或寫進程式碼。

## 視覺風格
- 深色底（`--ink`）＋米白文字（`--paper`），紅色強調（`--accent`）、金色點綴（`--gold`）。顏色定義在 `src/app/globals.css` 的 CSS 變數與 `@theme`。
- 字體：標題 Oswald（`font-display`）、內文 IBM Plex Mono（`font-mono`），中文 fallback PingFang TC／Noto Sans TC。
- 設計參考圖在 `reference/`，**已被 .gitignore 排除**，換電腦時這個資料夾不會跟著同步。
