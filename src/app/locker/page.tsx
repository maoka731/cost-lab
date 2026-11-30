import type { Metadata } from "next";
import { DesireLocker } from "@/components/desire-locker";

export const metadata: Metadata = {
  title: "慾望寄物所 | Costing Lab",
  description: "想買東西之前，先寄放在這裡，讓 AI 幫你看看這是需求、情緒，還是行銷。",
};

export default function LockerPage() {
  return <DesireLocker />;
}
