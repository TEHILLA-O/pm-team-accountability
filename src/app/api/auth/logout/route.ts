import { cookies } from "next/headers";
import { recordAudit } from "@/lib/audit";
import { clientIp, fail, guard, sessionFromRequest } from "@/lib/http";
import { cookieOptions, SESSION_COOKIE } from "@/lib/session";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const gate = await guard(request, "public");
    if (gate instanceof Response) return gate;
    const session = sessionFromRequest(request);
    const jar = await cookies();
    jar.set(SESSION_COOKIE, "", { ...cookieOptions(), maxAge: 0 });
    if (session) await recordAudit({ actor: session.role, role: session.role, action: "logout", ip: clientIp(request) });
    return Response.json({ ok: true });
  } catch (error) {
    return fail(error);
  }
}
