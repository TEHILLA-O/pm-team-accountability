import { cn } from "@/lib/cn";
import type { DeadlineState } from "@/lib/types";

const tones: Record<DeadlineState | "blocked", string> = {
  kept: "bg-[#e5f4ec] text-good",
  kept_late: "bg-[#f8efe3] text-soon",
  overdue: "bg-[#fde8e4] text-late",
  due_today: "bg-[#f8efe3] text-soon",
  due_soon: "bg-[#f8efe3] text-soon",
  upcoming: "bg-[#e7eef2] text-block",
  blocked: "bg-[#e7eef2] text-block",
};

export function StatusPill({ tone, children }: { tone: DeadlineState | "blocked"; children: React.ReactNode }) {
  return <span className={cn("inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium", tones[tone])}>{children}</span>;
}
