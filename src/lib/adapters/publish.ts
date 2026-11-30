import { fetchExternal } from "@/lib/fetch";
import type { WeeklyReport } from "@/lib/types";

function reportText(report: WeeklyReport): string {
  const lines = [
    report.headline,
    "",
    ...report.celebrations.map((line) => `Kept: ${line}`),
    "",
    ...report.needsSupport.map((item) => `Support: ${item.personName} on ${item.commitment}. ${item.suggestion}`),
    "",
    ...report.blockers.map((item) => `Blocker: ${item.summary} Waiting on ${item.waitingOn}.`),
    "",
    ...report.nextWeekFocus.map((line) => `Focus: ${line}`),
  ];
  return lines.join("\n");
}

export function notionConfigured(env: NodeJS.ProcessEnv = process.env): boolean {
  return Boolean(env.NOTION_API_KEY && env.NOTION_PARENT_PAGE_ID);
}

export async function publishNotion(
  report: WeeklyReport,
  env: NodeJS.ProcessEnv = process.env,
): Promise<{ ok: true; url: string; mocked: boolean } | { ok: false; error: string }> {
  const title = `Accountability notes ${report.weekStart} to ${report.weekEnd}`;
  if (!notionConfigured(env)) {
    return { ok: true, url: "https://www.notion.so/mock/northline-accountability", mocked: true };
  }
  const paragraphs = reportText(report)
    .split("\n")
    .filter(Boolean)
    .slice(0, 40)
    .map((line) => ({
      object: "block",
      type: "paragraph",
      paragraph: { rich_text: [{ type: "text", text: { content: line.slice(0, 1800) } }] },
    }));
  let response: Response;
  try {
    response = await fetchExternal("https://api.notion.com/v1/pages", {
    method: "POST",
    headers: {
      authorization: `Bearer ${env.NOTION_API_KEY}`,
      "content-type": "application/json",
      "notion-version": "2022-06-28",
    },
    body: JSON.stringify({
      parent: { page_id: env.NOTION_PARENT_PAGE_ID },
      properties: { title: { title: [{ text: { content: title } }] } },
      children: paragraphs,
    }),
    timeoutMs: 8000,
  });
  } catch {
    return { ok: false, error: "Notion did not answer in time." };
  }
  if (!response.ok) return { ok: false, error: `Notion did not create the page (${response.status}).` };
  const payload = (await response.json()) as { url?: string };
  return { ok: true, url: payload.url ?? "https://www.notion.so", mocked: false };
}

export function gmailConfigured(env: NodeJS.ProcessEnv = process.env): boolean {
  return Boolean(env.GMAIL_ACCESS_TOKEN);
}

function encodeRaw(message: string): string {
  return Buffer.from(message).toString("base64url");
}

export async function createGmailDraft(
  input: { to: string; subject: string; body: string; from?: string },
  env: NodeJS.ProcessEnv = process.env,
): Promise<{ ok: true; mocked: boolean } | { ok: false; error: string }> {
  if (!gmailConfigured(env)) return { ok: true, mocked: true };
  const from = input.from || env.GMAIL_SENDER || "me";
  const raw = encodeRaw(`From: ${from}\r\nTo: ${input.to}\r\nSubject: ${input.subject}\r\n\r\n${input.body}`);
  let response: Response;
  try {
    response = await fetchExternal("https://gmail.googleapis.com/gmail/v1/users/me/drafts", {
    method: "POST",
    headers: {
      authorization: `Bearer ${env.GMAIL_ACCESS_TOKEN}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({ message: { raw } }),
    timeoutMs: 8000,
  });
  } catch {
    return { ok: false, error: "Gmail did not answer in time." };
  }
  if (!response.ok) return { ok: false, error: `Gmail did not save the draft (${response.status}).` };
  return { ok: true, mocked: false };
}

export function sheetsConfigured(env: NodeJS.ProcessEnv = process.env): boolean {
  return Boolean(env.GOOGLE_SHEETS_ACCESS_TOKEN && env.GOOGLE_SHEETS_SPREADSHEET_ID);
}

export async function appendSheetRow(
  values: string[],
  env: NodeJS.ProcessEnv = process.env,
): Promise<{ ok: true; mocked: boolean } | { ok: false; error: string }> {
  if (!sheetsConfigured(env)) return { ok: true, mocked: true };
  const range = encodeURIComponent(env.GOOGLE_SHEETS_RANGE || "Sheet1!A1");
  let response: Response;
  try {
    response = await fetchExternal(
    `https://sheets.googleapis.com/v4/spreadsheets/${env.GOOGLE_SHEETS_SPREADSHEET_ID}/values/${range}:append?valueInputOption=USER_ENTERED`,
    {
      method: "POST",
      headers: {
        authorization: `Bearer ${env.GOOGLE_SHEETS_ACCESS_TOKEN}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ values: [values] }),
      timeoutMs: 8000,
    },
  );
  } catch {
    return { ok: false, error: "Sheets did not answer in time." };
  }
  if (!response.ok) return { ok: false, error: `Sheets did not append the row (${response.status}).` };
  return { ok: true, mocked: false };
}

export function reportPlainText(report: WeeklyReport): string {
  return reportText(report);
}
