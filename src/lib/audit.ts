import { randomUUID } from "crypto";
import { insertAudit, listAudit, type AuditRow } from "@/db/persist";
import { pgSql } from "@/db/pg";
import { log } from "@/lib/log";

const buffer: AuditRow[] = [];

export type AuditInput = {
  actor: string;
  role: string;
  action: string;
  detail?: string;
  ip: string;
};

export async function recordAudit(input: AuditInput): Promise<void> {
  const row: AuditRow = {
    id: randomUUID(),
    at: new Date().toISOString(),
    actor: input.actor,
    role: input.role,
    action: input.action,
    detail: (input.detail ?? "").slice(0, 240),
    ip: input.ip.slice(0, 64),
  };
  buffer.unshift(row);
  if (buffer.length > 200) buffer.pop();
  log("info", "audit", { action: row.action, actor: row.actor, role: row.role });
  if (!process.env.DATABASE_URL) return;
  try {
    await insertAudit(pgSql(), row);
  } catch (error) {
    log("error", "audit_write", { message: error instanceof Error ? error.message : "unavailable" });
  }
}

export async function recentAudit(limit = 20): Promise<AuditRow[]> {
  if (process.env.DATABASE_URL) {
    try {
      return await listAudit(pgSql(), limit);
    } catch (error) {
      log("warn", "audit_read", { message: error instanceof Error ? error.message : "unavailable" });
    }
  }
  return buffer.slice(0, limit);
}

export function clearAuditBuffer(): void {
  buffer.length = 0;
}
