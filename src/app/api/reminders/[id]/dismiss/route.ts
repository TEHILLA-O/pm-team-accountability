import { dismissDraft } from "@/lib/actions";
import { mutate, parseId } from "@/lib/http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  return mutate(request, "lead", "reminder_dismissed", async () => {
    const result = await dismissDraft(parseId(await context.params));
    return { status: result.ok ? 200 : 400, body: result };
  });
}
