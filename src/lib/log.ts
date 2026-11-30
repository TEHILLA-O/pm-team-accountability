const SECRET_KEYS = ["password", "token", "authorization", "cookie", "secret", "key", "dsn", "apikey"];

function scrub(value: unknown, depth = 0): unknown {
  if (depth > 4) return "[depth]";
  if (Array.isArray(value)) return value.slice(0, 20).map((item) => scrub(item, depth + 1));
  if (!value || typeof value !== "object") return value;
  const out: Record<string, unknown> = {};
  for (const [key, item] of Object.entries(value)) {
    if (SECRET_KEYS.some((secret) => key.toLowerCase().includes(secret))) {
      out[key] = "[redacted]";
    } else {
      out[key] = scrub(item, depth + 1);
    }
  }
  return out;
}

export function log(level: "info" | "warn" | "error", event: string, fields: Record<string, unknown> = {}): void {
  const line = JSON.stringify({
    time: new Date().toISOString(),
    level,
    event,
    ...(scrub(fields) as Record<string, unknown>),
  });
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
}
