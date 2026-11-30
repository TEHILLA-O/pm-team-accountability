import { importClickUp } from "@/lib/actions";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST() {
  const result = await importClickUp();
  if (!result.ok) return Response.json(result, { status: 400 });
  return Response.json(result);
}
