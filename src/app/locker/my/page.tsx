import type { Metadata } from "next";
import { MyLockerPage } from "@/components/my-locker-page";

export const metadata: Metadata = {
  title: "我的寄物櫃 · 欲望寄物所",
  description: "寄放中的東西、每月花在刀口上與阻止的衝動購物。",
};

export default function MyLockerRoute() {
  return <MyLockerPage />;
}
