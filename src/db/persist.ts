import type { Memory } from "@/lib/store";
import type {
  Blocker,
  Commitment,
  EmailDraft,
  NotionPublish,
  Person,
  Project,
  ReminderDraft,
  SentMessage,
  Settings,
  SheetRow,
  WeeklyReport,
} from "@/lib/types";
import type { Sql } from "@/db/sql";

export async function saveMemory(sql: Sql, memory: Memory): Promise<void> {
  await sql.transaction(async (tx) => {
    for (const table of [
      "sent_messages",
      "email_drafts",
      "notion_publishes",
      "sheet_rows",
      "reminder_drafts",
      "blockers",
      "commitments",
      "projects",
      "people",
      "app_state",
    ]) {
      await tx.exec(`DELETE FROM ${table}`);
    }
    for (const person of memory.people) await insertPerson(tx, person);
    for (const project of memory.projects) await insertProject(tx, project);
    for (const commitment of memory.commitments) await insertCommitment(tx, commitment);
    for (const blocker of memory.blockers) await insertBlocker(tx, blocker);
    for (const draft of memory.drafts) await insertDraft(tx, draft);
    for (const sent of memory.sent) await insertSent(tx, sent);
    for (const email of memory.emails) await insertEmail(tx, email);
    for (const page of memory.notion) await insertNotion(tx, page);
    for (const row of memory.sheets) await insertSheet(tx, row);
    await tx.query(
      `INSERT INTO app_state (id, version, today, settings_json, report_json, tracker_mode, tracker_warning)
       VALUES (1, $1, $2, $3, $4, $5, $6)`,
      [
        memory.version,
        memory.today,
        JSON.stringify(memory.settings),
        memory.report ? JSON.stringify(memory.report) : null,
        memory.trackerMode,
        memory.trackerWarning,
      ],
    );
  });
}

export async function loadMemory(sql: Sql): Promise<Memory | null> {
  const state = await sql.query<{
    version: number;
    today: string;
    settings_json: string;
    report_json: string | null;
    tracker_mode: string;
    tracker_warning: string | null;
  }>("SELECT version, today, settings_json, report_json, tracker_mode, tracker_warning FROM app_state WHERE id = 1");
  if (!state[0]) return null;
  const people = await sql.query<PersonRow>("SELECT * FROM people");
  const projects = await sql.query<ProjectRow>("SELECT * FROM projects");
  const commitments = await sql.query<CommitmentRow>("SELECT * FROM commitments");
  const blockers = await sql.query<BlockerRow>("SELECT * FROM blockers");
  const drafts = await sql.query<DraftRow>("SELECT * FROM reminder_drafts");
  const sent = await sql.query<SentRow>("SELECT * FROM sent_messages");
  const emails = await sql.query<EmailRow>("SELECT * FROM email_drafts");
  const notion = await sql.query<NotionRow>("SELECT * FROM notion_publishes");
  const sheets = await sql.query<SheetDbRow>("SELECT * FROM sheet_rows");
  const row = state[0];
  return {
    version: Number(row.version),
    today: row.today,
    people: people.map(personFrom),
    projects: projects.map(projectFrom),
    commitments: commitments.map(commitmentFrom),
    blockers: blockers.map(blockerFrom),
    drafts: drafts.map(draftFrom),
    sent: sent.map(sentFrom),
    emails: emails.map(emailFrom),
    notion: notion.map(notionFrom),
    sheets: sheets.map(sheetFrom),
    settings: asJson<Settings>(row.settings_json, { escalationAfterDays: 3, reminderLeadDays: 2, reminderAutoSend: false }),
    report: row.report_json ? asJson<WeeklyReport | null>(row.report_json, null) : null,
    trackerMode: row.tracker_mode === "clickup" ? "clickup" : "mock",
    trackerWarning: row.tracker_warning,
  };
}

export type AuditRow = {
  id: string;
  at: string;
  actor: string;
  role: string;
  action: string;
  detail: string;
  ip: string;
};

export async function insertAudit(sql: Sql, row: AuditRow): Promise<void> {
  await sql.query(
    `INSERT INTO audit_log (id, at, actor, role, action, detail, ip) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [row.id, row.at, row.actor, row.role, row.action, row.detail, row.ip],
  );
}

export async function listAudit(sql: Sql, limit: number): Promise<AuditRow[]> {
  return sql.query<AuditRow>("SELECT id, at, actor, role, action, detail, ip FROM audit_log ORDER BY at DESC LIMIT $1", [limit]);
}

async function insertPerson(sql: Sql, person: Person) {
  await sql.query(
    `INSERT INTO people (id, name, first_name, role, email, slack_handle, lead_id, hue) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
    [person.id, person.name, person.firstName, person.role, person.email, person.slackHandle, person.leadId, person.hue],
  );
}

async function insertProject(sql: Sql, project: Project) {
  await sql.query(`INSERT INTO projects (id, name, client, summary) VALUES ($1,$2,$3,$4)`, [project.id, project.name, project.client, project.summary]);
}

async function insertCommitment(sql: Sql, commitment: Commitment) {
  await sql.query(
    `INSERT INTO commitments (id, title, person_id, project_id, due_date, promised_on, status, completed_on, clickup_task_id)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
    [
      commitment.id,
      commitment.title,
      commitment.personId,
      commitment.projectId,
      commitment.dueDate,
      commitment.promisedOn,
      commitment.status,
      commitment.completedOn ?? null,
      commitment.clickupTaskId,
    ],
  );
}

async function insertBlocker(sql: Sql, blocker: Blocker) {
  await sql.query(
    `INSERT INTO blockers (id, commitment_id, person_id, project_id, summary, waiting_on, severity, raised_on, resolved_on)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
    [
      blocker.id,
      blocker.commitmentId,
      blocker.personId,
      blocker.projectId,
      blocker.summary,
      blocker.waitingOn,
      blocker.severity,
      blocker.raisedOn,
      blocker.resolvedOn ?? null,
    ],
  );
}

async function insertDraft(sql: Sql, draft: ReminderDraft) {
  await sql.query(
    `INSERT INTO reminder_drafts (id, kind, commitment_id, person_id, to_person_id, project_id, channel, body, reason, status, created_on, sent_on)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
    [
      draft.id,
      draft.kind,
      draft.commitmentId,
      draft.personId,
      draft.toPersonId,
      draft.projectId,
      draft.channel,
      draft.body,
      draft.reason,
      draft.status,
      draft.createdOn,
      draft.sentOn ?? null,
    ],
  );
}

async function insertSent(sql: Sql, sent: SentMessage) {
  await sql.query(
    `INSERT INTO sent_messages (id, draft_id, channel, body, to_name, sent_on, mocked) VALUES ($1,$2,$3,$4,$5,$6,$7)`,
    [sent.id, sent.draftId, sent.channel, sent.body, sent.toName, sent.sentOn, sent.mocked],
  );
}

async function insertEmail(sql: Sql, email: EmailDraft) {
  await sql.query(
    `INSERT INTO email_drafts (id, to_address, subject, body, created_on, mocked) VALUES ($1,$2,$3,$4,$5,$6)`,
    [email.id, email.to, email.subject, email.body, email.createdOn, email.mocked],
  );
}

async function insertNotion(sql: Sql, page: NotionPublish) {
  await sql.query(`INSERT INTO notion_publishes (id, title, url, created_on, mocked) VALUES ($1,$2,$3,$4,$5)`, [
    page.id,
    page.title,
    page.url,
    page.createdOn,
    page.mocked,
  ]);
}

async function insertSheet(sql: Sql, row: SheetRow) {
  await sql.query(`INSERT INTO sheet_rows (id, created_on, values_json, mocked) VALUES ($1,$2,$3,$4)`, [
    row.id,
    row.createdOn,
    JSON.stringify(row.values),
    row.mocked,
  ]);
}

type PersonRow = { id: string; name: string; first_name: string; role: string; email: string; slack_handle: string; lead_id: string | null; hue: string };
type ProjectRow = { id: string; name: string; client: string; summary: string };
type CommitmentRow = {
  id: string;
  title: string;
  person_id: string;
  project_id: string;
  due_date: string;
  promised_on: string;
  status: string;
  completed_on: string | null;
  clickup_task_id: string;
};
type BlockerRow = {
  id: string;
  commitment_id: string;
  person_id: string;
  project_id: string;
  summary: string;
  waiting_on: string;
  severity: string;
  raised_on: string;
  resolved_on: string | null;
};
type DraftRow = {
  id: string;
  kind: string;
  commitment_id: string;
  person_id: string;
  to_person_id: string;
  project_id: string;
  channel: string;
  body: string;
  reason: string;
  status: string;
  created_on: string;
  sent_on: string | null;
};
type SentRow = { id: string; draft_id: string; channel: string; body: string; to_name: string; sent_on: string; mocked: boolean };
type EmailRow = { id: string; to_address: string; subject: string; body: string; created_on: string; mocked: boolean };
type NotionRow = { id: string; title: string; url: string; created_on: string; mocked: boolean };
type SheetDbRow = { id: string; created_on: string; values_json: string; mocked: boolean };

function personFrom(row: PersonRow): Person {
  return {
    id: row.id,
    name: row.name,
    firstName: row.first_name,
    role: row.role,
    email: row.email,
    slackHandle: row.slack_handle,
    leadId: row.lead_id,
    hue: row.hue,
  };
}

function projectFrom(row: ProjectRow): Project {
  return { id: row.id, name: row.name, client: row.client, summary: row.summary };
}

function commitmentFrom(row: CommitmentRow): Commitment {
  return {
    id: row.id,
    title: row.title,
    personId: row.person_id,
    projectId: row.project_id,
    dueDate: row.due_date,
    promisedOn: row.promised_on,
    status: row.status === "done" ? "done" : "open",
    completedOn: row.completed_on ?? undefined,
    clickupTaskId: row.clickup_task_id,
  };
}

function blockerFrom(row: BlockerRow): Blocker {
  return {
    id: row.id,
    commitmentId: row.commitment_id,
    personId: row.person_id,
    projectId: row.project_id,
    summary: row.summary,
    waitingOn: row.waiting_on,
    severity: row.severity === "high" || row.severity === "low" ? row.severity : "medium",
    raisedOn: row.raised_on,
    resolvedOn: row.resolved_on ?? undefined,
  };
}

function draftFrom(row: DraftRow): ReminderDraft {
  return {
    id: row.id,
    kind: row.kind === "escalation" ? "escalation" : "nudge",
    commitmentId: row.commitment_id,
    personId: row.person_id,
    toPersonId: row.to_person_id,
    projectId: row.project_id,
    channel: row.channel,
    body: row.body,
    reason: row.reason,
    status: row.status === "sent" || row.status === "dismissed" ? row.status : "draft",
    createdOn: row.created_on,
    sentOn: row.sent_on ?? undefined,
  };
}

function sentFrom(row: SentRow): SentMessage {
  return { id: row.id, draftId: row.draft_id, channel: row.channel, body: row.body, toName: row.to_name, sentOn: row.sent_on, mocked: Boolean(row.mocked) };
}

function emailFrom(row: EmailRow): EmailDraft {
  return { id: row.id, to: row.to_address, subject: row.subject, body: row.body, createdOn: row.created_on, mocked: Boolean(row.mocked) };
}

function notionFrom(row: NotionRow): NotionPublish {
  return { id: row.id, title: row.title, url: row.url, createdOn: row.created_on, mocked: Boolean(row.mocked) };
}

function sheetFrom(row: SheetDbRow): SheetRow {
  return { id: row.id, createdOn: row.created_on, values: asJson<string[]>(row.values_json, []), mocked: Boolean(row.mocked) };
}

function asJson<T>(value: unknown, fallback: T): T {
  if (value == null) return fallback;
  if (typeof value === "string") {
    try {
      return JSON.parse(value) as T;
    } catch {
      return fallback;
    }
  }
  return value as T;
}
