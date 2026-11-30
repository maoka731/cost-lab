// 慾望寄物所的頁面（header 下拉選單、footer、分頁切換共用）
export const LOCKER_PAGES = [
  { href: "/locker", title: "慾望寄物所", en: "Overview", desc: "了解寄物所怎麼幫你判斷" },
  { href: "/locker/check-in", title: "寄物單", en: "Check-in", desc: "寄放一件想買的東西" },
  { href: "/locker/my", title: "我的寄物櫃", en: "My locker", desc: "寄放中的東西與每月統計" },
] as const;

export type LockerHref = (typeof LOCKER_PAGES)[number]["href"];
