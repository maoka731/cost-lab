import Link from "next/link";
import { MODELS } from "@/lib/wish";

const FAQS: { q: string; a: React.ReactNode }[] = [
  {
    q: "欲望寄物所是什麼？",
    a: "一個幫你在下單前冷靜一下的地方。寫下想買的東西和理由，AI 櫃台會問你幾個問題，再從需求性、實用性、划算、情緒安慰四個面向給你一張判定，並建議要冷靜幾天。",
  },
  {
    q: "需要付費嗎？",
    a: `網站本身免費。分析使用你自己的 OpenAI API Key（BYOK，自帶金鑰），費用由你的 OpenAI 帳號支付。用預設的 ${MODELS[0].label}，分析一次約 US$ ${MODELS[0].perRun}。`,
  },
  {
    q: "API Key 要去哪裡拿？",
    a: (
      <>
        登入 OpenAI 的開發者平台，在 API Keys 頁面建立一組金鑰，並確認帳號有可用額度。拿到後到
        <Link href="/locker/check-in#counter" className="mx-1 text-paper underline underline-offset-4 hover:text-accent">
          估價櫃檯頁的櫃台
        </Link>
        貼上就可以開始。
      </>
    ),
  },
  {
    q: "我的 API Key 安全嗎？",
    a: "金鑰只存在你這台裝置的瀏覽器裡。分析時會透過本站轉送給 OpenAI，伺服器不會儲存或記錄。在共用電腦上使用完，記得到櫃台清除金鑰。",
  },
  {
    q: "寄物單存在哪裡？換裝置還看得到嗎？",
    a: "目前是 demo 版本，寄物單和商品照片都存在你的瀏覽器裡，不會上傳。換瀏覽器、換裝置或清除網站資料後就會看不到。",
  },
  {
    q: "判定是怎麼算出來的？",
    a: "AI 依你們的對話替四個面向各打 0 到 100 分，再依分數對應到六種判定，例如「必要裝備」「療癒小確幸」「一時心動」。如果理由只是覺得可愛、好看、想要，需求性和實用性就會偏低；如果是有更便宜的選擇、但貴的這個常用又耐用，多花的錢值得，就有機會拿到高等級的寄物單。",
  },
  {
    q: "冷靜期可以自己調整嗎？",
    a: "可以。AI 會依值不值得買建議天數：建議買 0 到 3 天、寄放觀察 3 到 14 天、建議放手 14 到 30 天。你可以在估價分析結果用拉桿自由調整，成立寄物單時會用你調整後的天數。",
  },
  {
    q: "寄物單上的「還在等什麼？」「先放手吧」是什麼意思？",
    a: "那是寄物單的等級，判定越值得買，等級越高、卡片越華麗：還在等什麼？（五星）、值得帶回家（四星）、再想想吧（兩星）、先放手吧（一星）。星數也就是估價分析結果上的「CP 值分數」（滿分 5 顆星）。",
  },
  {
    q: "「阻止的衝動購物」怎麼計算？",
    a: "冷靜期過後你按下「放手」的寄物單，金額會算進當月的阻止金額。把卡片移出櫃子不會影響統計，你省下的每一筆都會被記住。",
  },
];

export function LockerFaq() {
  return (
    <section aria-labelledby="faq-title" className="mt-20 grid gap-10 sm:mt-28 lg:grid-cols-[1fr_2fr]">
      <div className="lg:sticky lg:top-24 lg:self-start">
        <p className="font-display text-xs tracking-[0.3em] text-muted uppercase">FAQ</p>
        <h2 id="faq-title" className="dash mt-3 font-display text-3xl font-medium tracking-wide sm:text-4xl">
          常見問題
        </h2>
        <p className="mt-6 max-w-xs text-sm leading-7 text-muted">
          第一次來寄物？這裡整理了大家最常問的事。
        </p>
      </div>

      <div className="border-b border-line">
        {FAQS.map((item, i) => (
          <details key={item.q} className="group border-t border-line">
            <summary className="flex cursor-pointer list-none items-start gap-4 py-5 transition-colors hover:text-paper sm:gap-6 [&::-webkit-details-marker]:hidden">
              <span className="w-7 shrink-0 pt-0.5 font-display text-sm text-muted">{String(i + 1).padStart(2, "0")}</span>
              <span className="flex-1 text-sm leading-7 sm:text-base">{item.q}</span>
              <span aria-hidden className="relative mt-2 size-3.5 shrink-0">
                <span className="absolute top-1/2 left-0 h-px w-full -translate-y-1/2 bg-current" />
                <span className="absolute top-0 left-1/2 h-full w-px -translate-x-1/2 bg-current transition-transform duration-300 group-open:scale-y-0" />
              </span>
            </summary>
            <div className="pb-6 pl-11 text-sm leading-7 text-muted sm:pl-13">{item.a}</div>
          </details>
        ))}
      </div>
    </section>
  );
}
