import { z } from "zod";
import { decideWrite } from "@/lib/access";
import { IdParam } from "@/lib/schemas";
import { recordAudit } from "@/lib/audit";
import { verifySessionToken } from "@/lib/auth";
import { log } from "@/lib/log";
import { captureException } from "@/lib/sentry";

export class HttpError extends Error {
  status: number;
  fields?: Record<string, string>;

  constructor(status: number, message: string, fields?: Record<string, string>) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

const hits = new Map<string, number[]>();

export function rateLimit(key: string, limit: number, windowMs: number, now = Date.now()): boolean {
  const recent = (hits.get(key) ?? []).filter((time) => now - time < windowMs);
  if (recent.length >= limit) {
    hits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.set(key, recent);
  return true;
}

export function resetRateLimit(): void {
  hits.clear();
}

export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim().slice(0, 64) || "local";
  return "local";
}

export type Gate = { actor: string; role: string };

export async function guard(request: Request, level: "public" | "read" | "login" | "lead" | "admin"): Promise<Gate | Response> {
  const url = new URL(request.url);
  if (url.search.length > 1024) return jsonError(400, "The request was not valid.");
  const declared = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(declared) && declared > 32_768) return jsonError(413, "The request was too large.");
  const type = request.headers.get("content-type") ?? "";
  if (request.method !== "GET" && request.method !== "HEAD" && (type.includes("multipart/form-data") || type.includes("application/octet-stream"))) {
    return jsonError(415, "This app does not accept file uploads.");
  }
  const ip = clientIp(request);
  const limit = level === "login" ? 5 : level === "lead" || level === "admin" ? 30 : 120;
  if (!rateLimit(`${level}:${ip}`, limit, 60_000)) {
    return jsonError(429, "Too many requests. Wait a moment and try again.");
  }
  if (level === "public" || level === "read" || level === "login") return { actor: "public", role: "public" };
  const session = sessionFromRequest(request);
  const decision = decideWrite(process.env, session, request.headers.get("x-api-key"), request.headers.get("authorization"), level);
  if (!decision.ok) {
    log("warn", "denied", { status: decision.status, path: url.pathname });
    return jsonError(decision.status, decision.error);
  }
  return { actor: decision.actor, role: decision.role };
}

export async function readLimited(request: Request, max = 32_768): Promise<string> {
  const type = request.headers.get("content-type") ?? "";
  if (type.includes("multipart/form-data") || type.includes("application/octet-stream")) {
    throw new HttpError(415, "This app does not accept file uploads.");
  }
  const declared = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(declared) && declared > max) throw new HttpError(413, "The request was too large.");
  const text = await request.text();
  if (text.length > max) throw new HttpError(413, "The request was too large.");
  return text;
}

export async function parseJson<T>(request: Request, schema: z.ZodType<T>): Promise<T> {
  const text = await readLimited(request);
  let data: unknown = {};
  if (text.trim()) {
    try {
      data = JSON.parse(text);
    } catch {
      throw new HttpError(400, "The request was not valid.");
    }
  }
  const parsed = schema.safeParse(data);
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path.join(".") || "request";
      if (!fields[key]) fields[key] = "Check this value.";
    }
    throw new HttpError(400, "The request was not valid.", fields);
  }
  return parsed.data;
}

export function parseId(params: { id: string }): string {
  const parsed = IdParam.safeParse(params);
  if (!parsed.success) throw new HttpError(400, "The request was not valid.");
  return parsed.data.id;
}

export async function readJson(request: Request, load: () => Promise<unknown> | unknown): Promise<Response> {
  try {
    const gate = await guard(request, "read");
    if (gate instanceof Response) return gate;
    return Response.json(await load());
  } catch (error) {
    return fail(error);
  }
}

export function jsonError(status: number, error: string, fields?: Record<string, string>): Response {
  return Response.json(fields ? { error, fields } : { error }, { status });
}

export function fail(error: unknown): Response {
  if (error instanceof HttpError) return jsonError(error.status, error.message, error.fields);
  const message = error instanceof Error ? error.message : "Unknown error";
  const stack = error instanceof Error ? error.stack : undefined;
  log("error", "unhandled", { message, stack });
  void captureException(error);
  return jsonError(500, "Something went wrong.");
}

export async function mutate(
  request: Request,
  level: "lead" | "admin",
  action: string,
  run: () => Promise<{ status: number; body: unknown; detail?: string }>,
): Promise<Response> {
  try {
    const gate = await guard(request, level);
    if (gate instanceof Response) return gate;
    const result = await run();
    if (result.status < 400) {
      await recordAudit({ actor: gate.actor, role: gate.role, action, detail: result.detail, ip: clientIp(request) });
    }
    return Response.json(result.body, { status: result.status });
  } catch (error) {
    return fail(error);
  }
}

export function sessionFromRequest(request: Request) {
  const token = request.headers.get("cookie")?.match(/(?:^|;\s*)nl_session=([^;]+)/)?.[1];
  return verifySessionToken(token ? decodeURIComponent(token) : undefined, process.env);
}
