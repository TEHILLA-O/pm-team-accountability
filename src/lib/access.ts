import { keyMatches, presentedKey, type EnvMap, type Role, type Session } from "@/lib/auth";

export type Access = {
  mode: "demo" | "protected";
  authEnabled: boolean;
  role: Role | null;
  canOperate: boolean;
  canAdmin: boolean;
  banner: string | null;
};

export type WriteDecision =
  | { ok: true; actor: string; role: Role | "api" }
  | { ok: false; status: number; error: string };

const READ_ONLY = "This site is read only. Set an admin password before changes are kept.";
const SIGN_IN = "Sign in to record changes.";

export function describeAccess(env: EnvMap, session: Session | null): Access {
  if (!env.ADMIN_PASSWORD) {
    return {
      mode: "demo",
      authEnabled: false,
      role: null,
      canOperate: false,
      canAdmin: false,
      banner: READ_ONLY,
    };
  }
  if (!session) {
    return {
      mode: "protected",
      authEnabled: true,
      role: null,
      canOperate: false,
      canAdmin: false,
      banner: SIGN_IN,
    };
  }
  const admin = session.role === "admin";
  return {
    mode: "protected",
    authEnabled: true,
    role: session.role,
    canOperate: true,
    canAdmin: admin,
    banner: admin ? null : "You are signed in as a lead. An admin still owns settings and publishing.",
  };
}

export function decideWrite(env: EnvMap, session: Session | null, apiKeyHeader: string | null, authorization: string | null, level: "lead" | "admin"): WriteDecision {
  if (keyMatches(presentedKey(apiKeyHeader, authorization), env.API_KEY)) {
    return { ok: true, actor: "api", role: "api" };
  }
  if (!env.ADMIN_PASSWORD && !env.API_KEY) {
    return { ok: false, status: 403, error: READ_ONLY };
  }
  if (!session) {
    return { ok: false, status: 401, error: env.API_KEY ? "Add the API key." : SIGN_IN };
  }
  if (level === "admin" && session.role !== "admin") {
    return { ok: false, status: 403, error: "Only an admin can do that." };
  }
  return { ok: true, actor: session.role, role: session.role };
}

export function decideMcp(env: EnvMap, apiKeyHeader: string | null, authorization: string | null): WriteDecision {
  if (!env.API_KEY) return { ok: true, actor: "public", role: "api" };
  if (keyMatches(presentedKey(apiKeyHeader, authorization), env.API_KEY)) {
    return { ok: true, actor: "api", role: "api" };
  }
  return { ok: false, status: 401, error: "Add the API key." };
}
