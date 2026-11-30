import { saveReportNotion } from "@/lib/actions";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST() {
  const result = await saveReportNotion();
  if (!result.ok) return Response.json(result, { status: 502 });
  return Response.json(result);
}
