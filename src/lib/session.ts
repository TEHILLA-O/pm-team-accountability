import { cookies } from "next/headers";
import { describeAccess, type Access } from "@/lib/access";
import { verifySessionToken, type Session } from "@/lib/auth";

export const SESSION_COOKIE = "nl_session";

export async function readSession(): Promise<Session | null> {
  const jar = await cookies();
  return verifySessionToken(jar.get(SESSION_COOKIE)?.value, process.env);
}

export async function currentAccess(): Promise<Access> {
  return describeAccess(process.env, await readSession());
}

export function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  };
}
