import { approveAllDrafts } from "@/lib/actions";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST() {
  return Response.json(await approveAllDrafts());
}
