import { saveReportNotion } from "@/lib/actions";
import { mutate } from "@/lib/http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export function POST(request: Request) {
  return mutate(request, "admin", "report_notion", async () => {
    const result = await saveReportNotion();
    return { status: result.ok ? 200 : 400, body: result };
  });
}
