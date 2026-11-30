"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { IconBag, IconKey } from "@/components/illustrations";
import { LOCKER_PAGES } from "@/lib/nav";

const ICONS = {
  "/locker": LockerMini,
  "/locker/check-in": IconBag,
  "/locker/my": IconKey,
} as const;

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const inLocker = pathname.startsWith("/locker");

  // 點選單外面或按 Esc 關閉
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-ink/95 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-stretch px-4 sm:px-8">
        <Link
          href="/locker"
          aria-label="Costing Lab"
          className="grid w-12 shrink-0 place-items-center border-x border-line font-display text-lg font-medium tracking-wide sm:w-20 sm:text-2xl"
        >
          C/L
        </Link>

        {/* 欲望寄物所：下拉選單 */}
        <div ref={wrapRef} className="relative flex items-stretch sm:static md:relative">
          <button
            type="button"
            aria-expanded={open}
            aria-controls="locker-menu"
            onClick={() => setOpen((v) => !v)}
            className={`flex items-center gap-1.5 px-3 font-display text-xs tracking-[0.15em] whitespace-nowrap transition-colors sm:gap-2 sm:px-6 sm:tracking-[0.2em] ${
              inLocker ? "text-paper" : "text-muted hover:text-paper"
            }`}
          >
            <span className={inLocker ? "underline decoration-accent decoration-2 underline-offset-[6px]" : ""}>欲望寄物所</span>
            <svg
              aria-hidden
              viewBox="0 0 24 24"
              className={`size-3.5 fill-none stroke-current stroke-2 transition-transform ${open ? "rotate-180" : ""}`}
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>

          {open && (
            <nav
              id="locker-menu"
              aria-label="欲望寄物所"
              className="rise fixed inset-x-0 top-16 z-50 border-y border-line bg-ink-deep shadow-2xl md:absolute md:top-full md:right-auto md:left-0 md:mt-px md:w-[340px] md:border"
            >
              <ul className="divide-y divide-line">
                {LOCKER_PAGES.map((page) => {
                  const Icon = ICONS[page.href];
                  const current = pathname === page.href;
                  return (
                    <li key={page.href}>
                      <Link
                        href={page.href}
                        onClick={() => setOpen(false)}
                        aria-current={current ? "page" : undefined}
                        className={`flex items-center gap-4 px-5 py-4 transition-colors hover:bg-paper/5 ${current ? "bg-paper/[0.06]" : ""}`}
                      >
                        <span className="grid size-10 shrink-0 place-items-center rounded-full border border-line">
                          <Icon className="size-4" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-baseline gap-2">
                            <span className="font-display text-sm tracking-[0.15em]">{page.title}</span>
                            <span className="font-display text-[10px] tracking-[0.2em] text-muted uppercase">{page.en}</span>
                          </span>
                          <span className="mt-0.5 block text-xs text-muted">{page.desc}</span>
                        </span>
                        {current && <span aria-hidden className="size-1.5 rounded-full bg-accent" />}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>
          )}
        </div>

        <div className="ml-auto flex items-center gap-4 border-r border-line pr-3 pl-1 sm:pr-6 sm:pl-2">
          <span className="hidden font-display text-[11px] tracking-[0.2em] text-muted uppercase lg:inline">
            Think before you buy
          </span>
          {pathname !== "/locker/check-in" && (
            <Link
              href="/locker/check-in"
              className="border border-paper px-2.5 py-1.5 font-display text-xs tracking-[0.1em] whitespace-nowrap sm:px-3 sm:tracking-[0.15em] transition-colors hover:bg-paper hover:text-ink"
            >
              前往寄物
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

/* 小寄物櫃圖示 */
function LockerMini({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <g fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinejoin="round">
        <rect x="3" y="3" width="18" height="18" />
        <path d="M12 3v18M3 12h18" />
        <path d="M8 7.5h1M15 7.5h1M8 16.5h1M15 16.5h1" strokeLinecap="round" />
      </g>
    </svg>
  );
}
