"use client";

import { useParallax, useReveal } from "@/lib/use-scroll-fx";

/** 捲進畫面時淡入上移 */
export function Reveal({
  children,
  delay = 0,
  className = "",
  as: Tag = "div",
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
  as?: "div" | "li" | "section";
}) {
  const ref = useReveal<HTMLDivElement>();
  return (
    <Tag
      ref={ref as React.Ref<never>}
      className={`reveal ${className}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </Tag>
  );
}

/** 視差圖層：依捲動速度位移（放在 relative 的區塊裡） */
export function Parallax({
  speed,
  max,
  className = "",
  children,
}: {
  speed: number;
  max?: number;
  className?: string;
  children: React.ReactNode;
}) {
  const ref = useParallax<HTMLDivElement>(speed, max);
  return (
    <div ref={ref} className={`will-change-transform ${className}`} aria-hidden>
      {children}
    </div>
  );
}

/** 背景的巨大空心字 */
export function OutlineWord({ text, speed = 0.25, className = "" }: { text: string; speed?: number; className?: string }) {
  return (
    <Parallax speed={speed} max={90} className={`pointer-events-none absolute inset-x-0 select-none ${className}`}>
      <p className="outline-word text-center font-display leading-none font-semibold uppercase">{text}</p>
    </Parallax>
  );
}
