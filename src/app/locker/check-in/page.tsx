import type { Metadata } from "next";
import { DesireLocker } from "@/components/desire-locker";

export const metadata: Metadata = {
  title: "寄物單 · 欲望寄物所",
  description: "寫下想買的東西，櫃台會跟你聊幾句，再給你一張寄物所判定。",
};

export default function CheckInPage() {
  return <DesireLocker />;
}
