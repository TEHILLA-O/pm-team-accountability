import { healthReport } from "@/lib/health";
import { fail, guard } from "@/lib/http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const gate = await guard(request, "public");
    if (gate instanceof Response) return gate;
    const report = await healthReport();
    return Response.json(report, { status: report.ok ? 200 : 503 });
  } catch (error) {
    return fail(error);
  }
}
