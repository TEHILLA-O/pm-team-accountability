import { saveReportEmail } from "@/lib/actions";
import { mutate } from "@/lib/http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export function POST(request: Request) {
  return mutate(request, "admin", "report_email", async () => {
    const result = await saveReportEmail();
    return { status: result.ok ? 200 : 400, body: result };
  });
}
