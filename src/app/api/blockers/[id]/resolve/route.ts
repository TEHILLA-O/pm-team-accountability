import { resolveBlocker } from "@/lib/actions";
import { mutate, parseId } from "@/lib/http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  return mutate(request, "lead", "blocker_resolved", async () => {
    const result = await resolveBlocker(parseId(await context.params));
    return { status: result.ok ? 200 : 404, body: result };
  });
}
