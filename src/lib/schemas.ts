import { z } from "zod";

const id = z.string().regex(/^[A-Za-z0-9_-]{1,80}$/);

export const IdParam = z.object({ id });

export const BlockerBody = z.object({
  commitmentId: id,
  summary: z.string().trim().min(3).max(200),
  waitingOn: z.string().trim().min(2).max(120),
  severity: z.enum(["low", "medium", "high"]),
});

export const SettingsBody = z
  .object({
    escalationAfterDays: z.number().int().min(1).max(14).optional(),
    reminderLeadDays: z.number().int().min(0).max(14).optional(),
    reminderAutoSend: z.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0);

export const LoginBody = z.object({
  password: z.string().min(1).max(200),
});

export const ClientErrorBody = z.object({
  message: z.string().trim().min(1).max(300),
  path: z.string().trim().min(1).max(200),
});

export const EmptyBody = z.object({}).strict();

export const McpEnvelope = z
  .object({
    jsonrpc: z.string().max(20).optional(),
    id: z.union([z.string().max(80), z.number(), z.null()]).optional(),
    method: z.string().max(80).optional(),
    params: z.record(z.string(), z.unknown()).optional(),
  })
  .passthrough();
