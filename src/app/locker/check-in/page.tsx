import type { Metadata } from "next";
import { DesireLocker } from "@/components/desire-locker";

export const metadata: Metadata = {
  title: "估價櫃檯 · 欲望寄物所",
  description: "寫下想買的東西，櫃台會跟你聊幾句，幫你的欲望估個價。",
};

export default function CheckInPage() {
  return <DesireLocker />;
}
