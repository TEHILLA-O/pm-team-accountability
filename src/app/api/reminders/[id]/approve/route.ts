import { approveDraft } from "@/lib/actions";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const result = await approveDraft(id);
  if (!result.ok) return Response.json(result, { status: 400 });
  return Response.json(result);
}
