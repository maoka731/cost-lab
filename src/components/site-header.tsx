import Link from "next/link";

const NAV = [
  { href: "/", label: "首頁", id: "home" },
  { href: "/locker", label: "慾望寄物所", id: "locker" },
] as const;

export function SiteHeader({ current }: { current: "home" | "locker" }) {
  return (
    <header className="flex border border-line">
      <Link
        href="/"
        aria-label="Costing Lab 首頁"
        className="grid w-16 shrink-0 place-items-center border-r border-line py-5 font-display text-xl font-medium tracking-wide sm:w-20 sm:text-2xl"
      >
        C/L
      </Link>
      <nav className="flex min-w-0 flex-1 items-center gap-6 overflow-x-auto px-5 sm:gap-12 sm:px-8">
        {NAV.map((item) => (
          <Link
            key={item.id}
            href={item.href}
            aria-current={current === item.id ? "page" : undefined}
            className={`shrink-0 font-display text-xs tracking-[0.2em] uppercase transition-colors ${
              current === item.id
                ? "text-paper underline decoration-accent decoration-2 underline-offset-[6px]"
                : "text-muted hover:text-paper"
            }`}
          >
            {item.label}
          </Link>
        ))}
      </nav>
      <p className="hidden items-center border-l border-line px-6 font-display text-[11px] tracking-[0.2em] text-muted uppercase md:flex">
        Think before you buy
      </p>
    </header>
  );
}
