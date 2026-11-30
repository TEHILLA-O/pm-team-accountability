import { pullClickUpTasks } from "@/lib/adapters/clickup";
import { postSlackMessage } from "@/lib/adapters/slack";
import { appendSheetRow, createGmailDraft, publishNotion, reportPlainText } from "@/lib/adapters/publish";
import { addDays, formatDay } from "@/lib/dates";
import { sanitizeCopy } from "@/lib/copy";
import { currentReport } from "@/lib/pipeline";
import { findPerson, getStore, resetDemo, saveStore, uid } from "@/lib/store";
import type { BlockerSeverity, Commitment, Settings } from "@/lib/types";

export async function approveDraft(id: string): Promise<{ ok: true; mocked: boolean; already?: boolean } | { ok: false; error: string }> {
  const memory = await getStore();
  const draft = memory.drafts.find((item) => item.id === id);
  if (!draft) return { ok: false, error: "Draft not found." };
  if (draft.status === "dismissed") return { ok: false, error: "That draft was dismissed." };
  if (draft.status === "sent") return { ok: true, mocked: true, already: true };
  const sent = await postSlackMessage(draft.body);
  if (!sent.ok) return sent;
  draft.status = "sent";
  draft.sentOn = memory.today;
  const recipient = findPerson(draft.toPersonId);
  memory.sent.unshift({
    id: uid("sent"),
    draftId: draft.id,
    channel: draft.channel,
    body: draft.body,
    toName: recipient?.name ?? "Team",
    sentOn: memory.today,
    mocked: sent.mocked,
  });
  await saveStore();
  return { ok: true, mocked: sent.mocked };
}

export async function dismissDraft(id: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const memory = await getStore();
  const draft = memory.drafts.find((item) => item.id === id);
  if (!draft) return { ok: false, error: "Draft not found." };
  if (draft.status === "sent") return { ok: false, error: "That note was already sent." };
  draft.status = "dismissed";
  await saveStore();
  return { ok: true };
}

export async function approveAllDrafts(): Promise<{ sent: number; failed: number; error?: string }> {
  const waiting = (await getStore()).drafts.filter((draft) => draft.status === "draft");
  let sent = 0;
  let failed = 0;
  let error: string | undefined;
  for (const draft of waiting) {
    const result = await approveDraft(draft.id);
    if (result.ok) sent += 1;
    else {
      failed += 1;
      error = result.error;
    }
  }
  return { sent, failed, error };
}

export async function markKept(id: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const memory = await getStore();
  const commitment = memory.commitments.find((item) => item.id === id);
  if (!commitment) return { ok: false, error: "Promise not found." };
  commitment.status = "done";
  commitment.completedOn = memory.today;
  for (const blocker of memory.blockers) {
    if (blocker.commitmentId === id && !blocker.resolvedOn) blocker.resolvedOn = memory.today;
  }
  memory.report = null;
  await saveStore();
  return { ok: true };
}

export async function reopenCommitment(id: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const memory = await getStore();
  const commitment = memory.commitments.find((item) => item.id === id);
  if (!commitment) return { ok: false, error: "Promise not found." };
  commitment.status = "open";
  delete commitment.completedOn;
  memory.report = null;
  await saveStore();
  return { ok: true };
}

export async function raiseBlocker(input: {
  commitmentId: string;
  summary: string;
  waitingOn: string;
  severity: BlockerSeverity;
}): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const memory = await getStore();
  const commitment = memory.commitments.find((item) => item.id === input.commitmentId);
  if (!commitment) return { ok: false, error: "Promise not found." };
  if (commitment.status === "done") return { ok: false, error: "That promise is already kept." };
  const summary = sanitizeCopy(input.summary);
  const waitingOn = sanitizeCopy(input.waitingOn);
  if (summary.length < 3 || waitingOn.length < 2) return { ok: false, error: "Add a short note about what you are waiting on." };
  const blocker = {
    id: uid("blocker"),
    commitmentId: commitment.id,
    personId: commitment.personId,
    projectId: commitment.projectId,
    summary,
    waitingOn,
    severity: input.severity,
    raisedOn: memory.today,
  };
  memory.blockers.unshift(blocker);
  memory.report = null;
  await saveStore();
  return { ok: true, id: blocker.id };
}

export async function resolveBlocker(id: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const memory = await getStore();
  const blocker = memory.blockers.find((item) => item.id === id);
  if (!blocker) return { ok: false, error: "Blocker not found." };
  blocker.resolvedOn = memory.today;
  memory.report = null;
  await saveStore();
  return { ok: true };
}

export async function importClickUp(): Promise<{ ok: true; count: number } | { ok: false; error: string }> {
  const pulled = await pullClickUpTasks();
  if (!pulled.ok) {
    (await getStore()).trackerWarning = pulled.error;
    await saveStore();
    return pulled;
  }
  const memory = await getStore();
  let unassigned = memory.people.find((person) => person.id === "unassigned");
  if (!unassigned) {
    unassigned = {
      id: "unassigned",
      name: "Unassigned",
      firstName: "Team",
      role: "Waiting for an owner",
      email: "unassigned@northline.example",
      slackHandle: "@channel",
      leadId: "amara",
      hue: "#5c6f73",
    };
    memory.people.push(unassigned);
  }
  if (!memory.projects.some((project) => project.id === "clickup")) {
    memory.projects.push({
      id: "clickup",
      name: "ClickUp list",
      client: "ClickUp",
      summary: "Tasks pulled from the connected list.",
    });
  }
  const commitments: Commitment[] = pulled.tasks.map((task) => {
    const owner =
      memory.people.find((person) => person.email.toLowerCase() === (task.assigneeEmail ?? "").toLowerCase()) ?? unassigned;
    return {
      id: `live_${task.clickupTaskId}`,
      title: sanitizeCopy(task.title).slice(0, 140) || "Untitled promise",
      personId: owner.id,
      projectId: "clickup",
      dueDate: task.dueDate ?? addDays(memory.today, 7),
      promisedOn: memory.today,
      status: task.status,
      completedOn: task.status === "done" ? memory.today : undefined,
      clickupTaskId: task.clickupTaskId,
    };
  });
  memory.commitments = commitments;
  memory.blockers = [];
  memory.drafts = [];
  memory.report = null;
  memory.trackerMode = "clickup";
  memory.trackerWarning = commitments.length === 0 ? "ClickUp returned an empty list." : null;
  await saveStore();
  return { ok: true, count: commitments.length };
}

export async function restoreDemo(): Promise<void> {
  await resetDemo();
}

export async function saveReportEmail(): Promise<{ ok: true; mocked: boolean } | { ok: false; error: string }> {
  const memory = await getStore();
  const report = await currentReport();
  const lead = memory.people.find((person) => person.leadId === null) ?? memory.people[0];
  const subject = `Accountability notes, ${formatDay(report.weekStart)} to ${formatDay(report.weekEnd)}`;
  const body = reportPlainText(report);
  const result = await createGmailDraft({ to: lead?.email ?? "amara.cole@northline.example", subject, body });
  if (!result.ok) return result;
  memory.emails.unshift({
    id: uid("email"),
    to: lead?.email ?? "",
    subject,
    body,
    createdOn: memory.today,
    mocked: result.mocked,
  });
  await saveStore();
  return { ok: true, mocked: result.mocked };
}

export async function saveReportNotion(): Promise<{ ok: true; url: string; mocked: boolean } | { ok: false; error: string }> {
  const memory = await getStore();
  const report = await currentReport();
  const result = await publishNotion(report);
  if (!result.ok) return result;
  memory.notion.unshift({
    id: uid("notion"),
    title: `Accountability notes ${formatDay(report.weekStart)} to ${formatDay(report.weekEnd)}`,
    url: result.url,
    createdOn: memory.today,
    mocked: result.mocked,
  });
  await saveStore();
  return result;
}

export async function saveReportSheet(): Promise<{ ok: true; mocked: boolean } | { ok: false; error: string }> {
  const memory = await getStore();
  const report = await currentReport();
  const values = [
    report.weekEnd,
    String(Math.round(report.onTimeRate * 100)),
    String(report.kept),
    String(report.pastDate),
    String(report.openBlockers),
  ];
  const result = await appendSheetRow(values);
  if (!result.ok) return result;
  memory.sheets.unshift({ id: uid("sheet"), createdOn: memory.today, values, mocked: result.mocked });
  await saveStore();
  return result;
}

export async function updateSettings(patch: Partial<Settings>): Promise<Settings> {
  const memory = await getStore();
  memory.settings = {
    escalationAfterDays: patch.escalationAfterDays ?? memory.settings.escalationAfterDays,
    reminderLeadDays: patch.reminderLeadDays ?? memory.settings.reminderLeadDays,
    reminderAutoSend: patch.reminderAutoSend ?? memory.settings.reminderAutoSend,
  };
  memory.report = null;
  await saveStore();
  return memory.settings;
}
