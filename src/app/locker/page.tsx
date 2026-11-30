import type { Metadata } from "next";
import { LockerLanding } from "@/components/locker-landing";

export const metadata: Metadata = {
  title: "欲望寄物所",
  description: "想買什麼，先寄放在這裡。AI 櫃台陪你聊聊，從四個面向判定值不值得買。",
};

export default function LockerLandingPage() {
  return <LockerLanding />;
}
