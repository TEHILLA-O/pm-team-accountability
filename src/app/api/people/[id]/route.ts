import { personView } from "@/lib/view";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const person = personView(id);
  if (!person) return Response.json({ error: "Person not found." }, { status: 404 });
  return Response.json(person);
}
