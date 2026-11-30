import type { BlockerSeverity, DeadlineState } from "@/lib/types";

export const STATE_LABEL: Record<DeadlineState, string> = {
  kept: "Kept",
  kept_late: "Closed late",
  overdue: "Past date",
  due_today: "Due today",
  due_soon: "Due soon",
  upcoming: "Ahead",
};

export const SEVERITY_LABEL: Record<BlockerSeverity, string> = {
  low: "Small",
  medium: "Needs a hand",
  high: "Stuck",
};

export const AGENCY = {
  name: "Northline Studio",
  place: "London",
  product: "Team Accountability and Follow up",
  lede: "A calm check on the promises people made, with a kind note when a date needs a hand.",
};
