import { fail, guard, parseJson } from "@/lib/http";
import { log } from "@/lib/log";
import { ClientErrorBody } from "@/lib/schemas";
import { captureException } from "@/lib/sentry";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const gate = await guard(request, "public");
    if (gate instanceof Response) return gate;
    const body = await parseJson(request, ClientErrorBody);
    log("error", "client", { path: body.path, message: body.message });
    await captureException(new Error(body.message));
    return Response.json({ ok: true });
  } catch (error) {
    return fail(error);
  }
}
