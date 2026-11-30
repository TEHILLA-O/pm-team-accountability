import { cookies } from "next/headers";
import { recordAudit } from "@/lib/audit";
import { issueSession, passwordRole, signingSecret } from "@/lib/auth";
import { clientIp, fail, guard, jsonError, parseJson } from "@/lib/http";
import { LoginBody } from "@/lib/schemas";
import { cookieOptions, SESSION_COOKIE } from "@/lib/session";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const gate = await guard(request, "login");
    if (gate instanceof Response) return gate;
    const body = await parseJson(request, LoginBody);
    if (!process.env.ADMIN_PASSWORD && !process.env.LEAD_PASSWORD) {
      return jsonError(400, "This demo has no password yet.");
    }
    const role = passwordRole(body.password, process.env);
    const ip = clientIp(request);
    if (!role) {
      await recordAudit({ actor: "anonymous", role: "none", action: "login_failed", ip });
      return jsonError(401, "That password did not match.");
    }
    const secret = signingSecret(process.env);
    if (!secret) return jsonError(500, "Something went wrong.");
    const jar = await cookies();
    jar.set(SESSION_COOKIE, issueSession(role, secret), cookieOptions());
    await recordAudit({ actor: role, role, action: "login", ip });
    return Response.json({ ok: true, role });
  } catch (error) {
    return fail(error);
  }
}
