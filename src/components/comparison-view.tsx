import type { Judgement } from "@/lib/wish";

/* 商品比一比：優點、較便宜的替代與缺點、多花的錢換到什麼 */
export function ComparisonView({ comparison }: { comparison: NonNullable<Judgement["comparison"]> }) {
  return (
    <div className="space-y-7">
      {comparison.strengths.length > 0 && (
        <div>
          <p className="font-display text-[11px] tracking-[0.25em] text-muted uppercase">它的優點</p>
          <ul className="mt-3 space-y-2">
            {comparison.strengths.map((t) => (
              <li key={t} className="flex gap-3 text-sm leading-6">
                <span aria-hidden className="mt-[0.55rem] size-1.5 shrink-0 bg-paper" />
                {t}
              </li>
            ))}
          </ul>
        </div>
      )}

      {comparison.alternatives.length > 0 && (
        <div>
          <p className="font-display text-[11px] tracking-[0.25em] text-muted uppercase">比較便宜的選擇</p>
          <ul className="mt-3 divide-y divide-line-soft border-y border-line-soft">
            {comparison.alternatives.map((a) => (
              <li key={a.name} className="grid gap-1 py-4 sm:grid-cols-[minmax(0,11rem)_1fr] sm:gap-6">
                <div>
                  <p className="text-sm font-medium">{a.name}</p>
                  {a.price && <p className="mt-1 font-display text-sm tracking-wide text-paper/90">{a.price}</p>}
                  {a.brands.length > 0 && <p className="mt-1 text-xs leading-5 text-muted">例如 {a.brands.join("、")}</p>}
                </div>
                <p className="text-sm leading-6 text-paper/85">
                  <span className="mr-2 font-medium text-accent">缺點</span>
                  {a.downside}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}

      {comparison.verdict && (
        <p className="border-l-2 border-paper pl-4 text-sm leading-7">
          <span className="block font-display text-[11px] tracking-[0.25em] text-muted uppercase">多花的錢換到</span>
          {comparison.verdict}
        </p>
      )}

      <p className="text-[11px] leading-5 text-muted">品牌與價位由 AI 依一般知識整理，為大約的參考價，購買前請以官方規格與實際售價為準。</p>
    </div>
  );
}
