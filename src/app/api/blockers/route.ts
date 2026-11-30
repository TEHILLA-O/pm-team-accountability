import { z } from "zod";
import { raiseBlocker } from "@/lib/actions";
import { blockerBoard } from "@/lib/view";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const schema = z.object({
  commitmentId: z.string().min(1),
  summary: z.string().min(3).max(200),
  waitingOn: z.string().min(2).max(120),
  severity: z.enum(["low", "medium", "high"]),
});

export function GET() {
  return Response.json(blockerBoard());
}

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Add a short note about what you are waiting on." }, { status: 400 });
  const result = raiseBlocker(parsed.data);
  if (!result.ok) return Response.json(result, { status: 400 });
  return Response.json(result, { status: 201 });
}
