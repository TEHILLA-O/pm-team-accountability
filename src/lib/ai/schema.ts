import { z } from "zod";

export const ReminderRewriteSchema = z.object({
  messages: z
    .array(
      z.object({
        commitmentId: z.string().min(1),
        kind: z.enum(["nudge", "escalation"]),
        body: z.string().min(12).max(700),
      }),
    )
    .max(40),
});

export const ReportNarrativeSchema = z.object({
  headline: z.string().min(8).max(200),
  people: z
    .array(
      z.object({
        personId: z.string().min(1),
        note: z.string().min(4).max(320),
      }),
    )
    .max(20),
  celebrations: z.array(z.string().min(4).max(240)).max(6),
  needsSupport: z
    .array(
      z.object({
        commitmentId: z.string().min(1),
        suggestion: z.string().min(4).max(320),
      }),
    )
    .max(20),
  nextWeekFocus: z.array(z.string().min(4).max(220)).max(5),
});

export type ReminderRewrite = z.infer<typeof ReminderRewriteSchema>;
export type ReportNarrative = z.infer<typeof ReportNarrativeSchema>;

export function extractJson(text: string): unknown {
  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const start = trimmed.indexOf("{");
    const end = trimmed.lastIndexOf("}");
    if (start >= 0 && end > start) return JSON.parse(trimmed.slice(start, end + 1));
    throw new Error("Model did not return JSON.");
  }
}
