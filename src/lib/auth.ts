import { createHash, createHmac, timingSafeEqual } from "crypto";

export type Role = "admin" | "lead";

export type Session = {
  role: Role;
  exp: number;
};

export type EnvMap = Record<string, string | undefined>;

const WEEK = 60 * 60 * 24 * 7;

export function signingSecret(env: EnvMap): string | null {
  if (env.AUTH_SECRET) return env.AUTH_SECRET;
  if (env.ADMIN_PASSWORD) return env.ADMIN_PASSWORD;
  return null;
}

export function signSession(session: Session, secret: string): string {
  const body = Buffer.from(JSON.stringify(session)).toString("base64url");
  const sig = createHmac("sha256", secret).update(body).digest("base64url");
  return `${body}.${sig}`;
}

export function issueSession(role: Role, secret: string, now = Date.now()): string {
  return signSession({ role, exp: Math.floor(now / 1000) + WEEK }, secret);
}

export function verifySessionToken(token: string | undefined, env: EnvMap, now = Date.now()): Session | null {
  const secret = signingSecret(env);
  if (!token || !secret) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig || token.split(".").length !== 2) return null;
  const expected = createHmac("sha256", secret).update(body).digest("base64url");
  const left = Buffer.from(sig);
  const right = Buffer.from(expected);
  if (left.length !== right.length || !timingSafeEqual(left, right)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as Session;
    if (parsed.role !== "admin" && parsed.role !== "lead") return null;
    if (typeof parsed.exp !== "number" || parsed.exp < Math.floor(now / 1000)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function safeEqual(left: string, right: string): boolean {
  const a = createHash("sha256").update(left).digest();
  const b = createHash("sha256").update(right).digest();
  return timingSafeEqual(a, b);
}

export function passwordRole(password: string, env: EnvMap): Role | null {
  if (env.ADMIN_PASSWORD && safeEqual(password, env.ADMIN_PASSWORD)) return "admin";
  if (env.LEAD_PASSWORD && safeEqual(password, env.LEAD_PASSWORD)) return "lead";
  return null;
}

export function presentedKey(header: string | null, authorization: string | null): string | null {
  if (header?.trim()) return header.trim();
  if (authorization && authorization.toLowerCase().startsWith("bearer ")) return authorization.slice(7).trim();
  return null;
}

export function keyMatches(presented: string | null, expected: string | undefined): boolean {
  if (!presented || !expected) return false;
  return safeEqual(presented, expected);
}
