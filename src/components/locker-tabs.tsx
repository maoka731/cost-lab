"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LOCKER_PAGES } from "@/lib/nav";

const SUB_PAGES = LOCKER_PAGES.filter((p) => p.href !== "/locker");

/**
 * 寄物單／我的寄物櫃 共用的頁首：麵包屑 + 標題 + 分頁切換
 * desc 傳陣列時，平板以上每一段各佔一行、不在句中斷開；手機則接在一起自然換行
 */
export function LockerPageHeader({ title, en, desc }: { title: string; en: string; desc: string | string[] }) {
  const lines = Array.isArray(desc) ? desc : [desc];
  const pathname = usePathname();

  return (
    <div className="flex flex-col gap-6 border-b border-line pt-10 pb-8 sm:pt-14 md:flex-row md:items-end md:justify-between">
      <div>
        <nav aria-label="麵包屑" className="font-display text-[11px] tracking-[0.25em] text-muted">
          <Link href="/locker" className="hover:text-paper">
            欲望寄物所
          </Link>
          <span className="mx-2">/</span>
          <span className="text-paper">{title}</span>
        </nav>
        <h1 className="mt-4 font-display text-4xl font-medium tracking-wide sm:text-5xl">
          {title}
          <span className="ml-3 align-middle font-display text-sm tracking-[0.25em] text-muted uppercase">{en}</span>
        </h1>
        <p className="mt-3 text-sm leading-7 text-pretty text-muted">
          {lines.map((line) => (
            <span key={line} className="md:block md:whitespace-nowrap">
              {line}
            </span>
          ))}
        </p>
      </div>

      <nav aria-label="切換分頁" className="grid grid-cols-2 border border-line md:w-80">
        {SUB_PAGES.map((page, i) => {
          const current = pathname === page.href;
          return (
            <Link
              key={page.href}
              href={page.href}
              aria-current={current ? "page" : undefined}
              className={`px-4 py-3 text-center font-display text-sm tracking-[0.15em] transition-colors ${
                i === 0 ? "border-r border-line" : ""
              } ${current ? "bg-paper text-ink" : "hover:bg-paper/5"}`}
            >
              {page.title}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
