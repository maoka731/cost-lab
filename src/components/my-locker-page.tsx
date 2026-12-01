"use client";

import Link from "next/link";
import { AppraisalHistory } from "@/components/appraisal-history";
import { LockerPageHeader } from "@/components/locker-tabs";
import { MyLocker } from "@/components/my-locker";
import { useOpenAISettings } from "@/lib/use-openai-settings";

export function MyLockerPage() {
  const { settings } = useOpenAISettings();

  return (
    <div className="mx-auto w-full max-w-6xl px-4 sm:px-8">
      <LockerPageHeader
        title="我的寄物櫃"
        en="My locker"
        desc={["寄物單和估價紀錄都在這裡。開封日到了就決定買或放手，", "每個月的消費會自動幫你統計。"]}
      />
      <div className="mt-10">
        <MyLocker budget={settings.monthlyBudget} />
      </div>
      <div className="mt-10">
        <AppraisalHistory />
      </div>
      <div className="mt-10 flex flex-col items-start justify-between gap-4 border border-line px-6 py-6 sm:flex-row sm:items-center">
        <p className="text-sm text-muted">又有想買的東西了嗎？先來幫它估個價。</p>
        <Link
          href="/locker/check-in"
          className="bg-paper px-6 py-3 font-display text-sm tracking-[0.2em] text-ink transition-colors hover:bg-accent hover:text-paper"
        >
          前往估價 →
        </Link>
      </div>
    </div>
  );
}
