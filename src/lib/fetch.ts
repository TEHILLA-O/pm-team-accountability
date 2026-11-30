import { log } from "@/lib/log";

type Extra = {
  timeoutMs?: number;
  retries?: number;
  idempotent?: boolean;
};

export async function fetchExternal(url: string, init: RequestInit & Extra = {}): Promise<Response> {
  const { timeoutMs = 8000, retries = 0, idempotent = false, ...rest } = init;
  const attempts = idempotent ? retries + 1 : 1;
  let lastStatus = 0;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      const response = await fetch(url, { ...rest, signal: AbortSignal.timeout(timeoutMs) });
      const retryable = response.status === 429 || response.status >= 500;
      if (idempotent && retryable && attempt < attempts - 1) {
        lastStatus = response.status;
        await wait(150 * (attempt + 1));
        continue;
      }
      if (!response.ok) log("warn", "outbound", { host: hostOf(url), status: response.status });
      return response;
    } catch (error) {
      lastStatus = 0;
      log("warn", "outbound", { host: hostOf(url), status: lastStatus, timedOut: true });
      if (!idempotent || attempt === attempts - 1) {
        if (error instanceof Error && error.name === "TimeoutError") {
          throw new Error("The outside service did not answer in time.");
        }
        throw new Error("The outside service did not answer in time.");
      }
      await wait(150 * (attempt + 1));
    }
  }
  log("warn", "outbound", { host: hostOf(url), status: lastStatus });
  throw new Error("The outside service did not answer in time.");
}

function hostOf(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return "unknown";
  }
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
