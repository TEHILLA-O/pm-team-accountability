import { mutate, readJson } from "@/lib/http";
import { refreshReport } from "@/lib/pipeline";
import { reportView } from "@/lib/view";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export function GET(request: Request) {
  return readJson(request, () => reportView());
}

export function POST(request: Request) {
  return mutate(request, "lead", "report_refresh", async () => {
    const report = await refreshReport();
    return { status: 200, body: { report } };
  });
}
