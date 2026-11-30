import { fetchExternal } from "@/lib/fetch";
import { log } from "@/lib/log";

export function sentryEnabled(env: Record<string, string | undefined> = process.env): boolean {
  return Boolean(env.SENTRY_DSN);
}

export async function captureException(error: unknown, env: Record<string, string | undefined> = process.env): Promise<void> {
  const dsn = env.SENTRY_DSN;
  if (!dsn) return;
  try {
    const url = new URL(dsn);
    const project = url.pathname.replace(/^\//, "");
    const store = `${url.protocol}//${url.host}/api/${project}/store/`;
    const message = error instanceof Error ? error.message : "Unknown error";
    const name = error instanceof Error ? error.name : "Error";
    const frames =
      error instanceof Error && error.stack
        ? error.stack
            .split("\n")
            .slice(0, 12)
            .map((line) => ({ filename: "server", function: line.trim().slice(0, 180) }))
        : [];
    await fetchExternal(store, {
      method: "POST",
      timeoutMs: 2000,
      headers: {
        "content-type": "application/json",
        "x-sentry-auth": `Sentry sentry_version=7, sentry_client=northline/1.0, sentry_key=${url.username}`,
      },
      body: JSON.stringify({
        event_id: crypto.randomUUID().replace(/-/g, ""),
        timestamp: new Date().toISOString(),
        platform: "node",
        level: "error",
        exception: { values: [{ type: name, value: message.slice(0, 500), stacktrace: { frames } }] },
      }),
    });
  } catch {
    log("warn", "sentry", { sent: false });
  }
}
