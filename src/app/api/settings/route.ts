import { z } from "zod";
import { updateSettings } from "@/lib/actions";
import { settingsView } from "@/lib/view";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const schema = z
  .object({
    escalationAfterDays: z.number().int().min(1).max(14).optional(),
    reminderLeadDays: z.number().int().min(0).max(14).optional(),
    reminderAutoSend: z.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0);

export function GET() {
  return Response.json(settingsView());
}

export async function PUT(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Those settings are not valid." }, { status: 400 });
  return Response.json({ settings: updateSettings(parsed.data) });
}
