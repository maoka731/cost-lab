import { TIER_STARS, type Tier } from "@/lib/wish";

const STAR = "M12 2.8l2.8 5.7 6.3.9-4.6 4.4 1.1 6.2L12 17.1 6.4 20l1.1-6.2L2.9 9.4l6.3-.9z";

/**
 * CP 值分數：等於寄物單的星數（滿分 5）。
 * 鏤空的「CP」字樣 + 實心大數字，下方一排星星；SSR 用金色。
 */
export function CpScore({ tier, className = "" }: { tier: Tier; className?: string }) {
  const stars = TIER_STARS[tier];
  const ssr = tier === "SSR";
  const color = ssr ? "var(--gold-light)" : "var(--paper)";

  return (
    <div className={`flex flex-col items-end gap-1.5 ${className}`} role="img" aria-label={`CP 值分數 ${stars} 分，滿分 5 分`}>
      <p aria-hidden className="flex items-baseline gap-1.5 font-display leading-none font-medium">
        <span
          className="text-2xl tracking-[0.08em] text-transparent sm:text-3xl"
          style={{ WebkitTextStroke: `1px ${ssr ? "rgb(243 225 168 / 0.7)" : "rgb(244 242 238 / 0.55)"}` }}
        >
          CP
        </span>
        <span className="text-4xl sm:text-5xl" style={{ color }}>
          {stars}
        </span>
        <span className="text-sm text-muted">/5</span>
      </p>
      <span aria-hidden className="flex gap-1">
        {Array.from({ length: 5 }, (_, i) => (
          <svg key={i} viewBox="0 0 24 24" className="size-3.5 sm:size-4">
            <path
              d={STAR}
              fill={i < stars ? color : "none"}
              stroke={i < stars ? color : "rgb(244 242 238 / 0.3)"}
              strokeWidth={1.5}
              strokeLinejoin="round"
            />
          </svg>
        ))}
      </span>
    </div>
  );
}
