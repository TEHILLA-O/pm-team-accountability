import { recentAudit } from "@/lib/audit";
import { fail, guard } from "@/lib/http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const gate = await guard(request, "admin");
    if (gate instanceof Response) return gate;
    return Response.json({ entries: await recentAudit(50) });
  } catch (error) {
    return fail(error);
  }
}
