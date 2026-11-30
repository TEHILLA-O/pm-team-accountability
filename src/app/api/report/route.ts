import { refreshReport } from "@/lib/pipeline";
import { reportView } from "@/lib/view";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export function GET() {
  return Response.json(reportView());
}

export async function POST() {
  const report = await refreshReport();
  return Response.json({ report });
}
