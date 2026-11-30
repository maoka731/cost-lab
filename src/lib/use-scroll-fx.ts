"use client";

// 滾動效果：視差位移與進場淡入。直接改 DOM style / class，不觸發 React 重新渲染。
import { useEffect, useRef } from "react";

const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * 視差：元素依「所在區塊離畫面中心的距離 × speed」上下位移。
 * speed > 0 比捲動慢（往下沉），speed < 0 比捲動快；位移量限制在 ±max px，避免跑進相鄰區塊。
 */
export function useParallax<T extends HTMLElement>(speed: number, max = 120) {
  const ref = useRef<T>(null);

  useEffect(() => {
    const el = ref.current;
    const anchor = el?.parentElement;
    if (!el || !anchor || reduceMotion()) return;

    let frame = 0;
    const update = () => {
      frame = 0;
      const rect = anchor.getBoundingClientRect();
      const raw = (rect.top + rect.height / 2 - window.innerHeight / 2) * speed;
      const offset = Math.max(-max, Math.min(max, raw));
      el.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [speed, max]);

  return ref;
}

/** 進場：元素捲進畫面時加上 .is-visible（搭配 CSS 的 .reveal） */
export function useReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reduceMotion() || !("IntersectionObserver" in window)) {
      el.classList.add("is-visible");
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.classList.add("is-visible");
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -12% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return ref;
}
