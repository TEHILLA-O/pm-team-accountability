import { fail, guard, parseId } from "@/lib/http";
import { personView } from "@/lib/view";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const gate = await guard(request, "read");
    if (gate instanceof Response) return gate;
    const id = parseId(await context.params);
    const view = await personView(id);
    if (!view) return Response.json({ error: "Person not found." }, { status: 404 });
    return Response.json(view);
  } catch (error) {
    return fail(error);
  }
}
