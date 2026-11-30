import Link from "next/link";
import { LOCKER_PAGES } from "@/lib/nav";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-line">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-12 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <p className="font-display text-2xl tracking-wide">C/L</p>
          <p className="mt-1 font-display text-[11px] tracking-[0.25em] text-muted uppercase">Costing Lab</p>
          <p className="mt-4 max-w-xs text-xs leading-6 text-muted">
            想買什麼，先寄放在這裡。冷靜一下，再決定要不要帶回家。
          </p>
        </div>

        <nav aria-label="頁尾導覽">
          <p className="font-display text-[11px] tracking-[0.25em] text-muted uppercase">Desire Locker</p>
          <ul className="mt-4 space-y-2.5 text-sm">
            {LOCKER_PAGES.map((page) => (
              <li key={page.href}>
                <Link href={page.href} className="transition-colors hover:text-accent">
                  {page.title}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <p className="font-display text-[11px] tracking-[0.25em] text-muted uppercase">BYOK</p>
          <p className="mt-4 text-xs leading-6 text-muted">
            分析使用你自己的 OpenAI API Key，金鑰與寄物單只存在你的瀏覽器裡，不會上傳到我們的伺服器。
          </p>
        </div>
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-1 px-4 py-4 font-display text-[10px] tracking-[0.2em] text-muted uppercase sm:flex-row sm:justify-between sm:px-8">
          <span>© 2026 Costing Lab</span>
          <span>Think twice · Buy once</span>
        </div>
      </div>
    </footer>
  );
}
