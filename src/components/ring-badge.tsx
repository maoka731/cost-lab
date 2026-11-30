import { useId } from "react";

// 參考圖中的環形文字徽章
interface Props {
  text: string;
  children: React.ReactNode;
  className?: string;
  spin?: boolean;
}

export function RingBadge({ text, children, className = "", spin = false }: Props) {
  const pathId = useId();
  // 文字太短時重複，讓字距不會過鬆
  const ringText = text.repeat(Math.max(1, Math.round(40 / text.length)));
  return (
    <div className={`relative aspect-square ${className}`}>
      <svg viewBox="0 0 200 200" aria-hidden className={`absolute inset-0 size-full ${spin ? "spin-slow" : ""}`}>
        <defs>
          <path id={pathId} d="M100,100 m-78,0 a78,78 0 1,1 156,0 a78,78 0 1,1 -156,0" />
        </defs>
        <text className="fill-current font-display text-[15px] tracking-[0.32em] uppercase">
          {/* 文字平均鋪滿整個圓周（2π×78 ≈ 490） */}
          <textPath href={`#${pathId}`} textLength={488} lengthAdjust="spacing">{ringText}</textPath>
        </text>
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  );
}
