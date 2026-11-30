import { clickUpConfigured } from "@/lib/adapters/clickup";
import { gmailConfigured, notionConfigured, sheetsConfigured } from "@/lib/adapters/publish";
import { slackIsLive } from "@/lib/adapters/slack";
import { deadlineMetrics, openBlockerFor, snapshotAll } from "@/lib/analysis/deadlines";
import { loadByPerson, projectRollup } from "@/lib/analysis/report";
import { selectProvider } from "@/lib/ai/provider";
import { currentReport } from "@/lib/pipeline";
import { duePhrase, formatDay } from "@/lib/dates";
import { STATE_LABEL } from "@/lib/labels";
import { getStore, worldOf, type Memory } from "@/lib/store";
import type { DeadlineState } from "@/lib/types";

export type CommitmentRow = {
  id: string;
  title: string;
  personId: string;
  personName: string;
  firstName: string;
  hue: string;
  projectId: string;
  projectName: string;
  dueDate: string;
  dueLabel: string;
  state: DeadlineState;
  stateLabel: string;
  blocked: boolean;
  blockerId?: string;
  blockerSummary?: string;
  waitingOn?: string;
  daysPast: number;
  done: boolean;
};

function rowsFor(memory: Memory, personId?: string): CommitmentRow[] {
  const snapshots = snapshotAll(memory.commitments, memory.blockers, memory.today, memory.settings.reminderLeadDays);
  const byId = new Map(snapshots.map((snapshot) => [snapshot.id, snapshot]));
  return memory.commitments
    .filter((commitment) => (personId ? commitment.personId === personId : true))
    .map((commitment) => {
      const person = memory.people.find((item) => item.id === commitment.personId);
      const project = memory.projects.find((item) => item.id === commitment.projectId);
      const snapshot = byId.get(commitment.id)!;
      const blocker = openBlockerFor(commitment.id, memory.blockers, memory.today);
      return {
        id: commitment.id,
        title: commitment.title,
        personId: commitment.personId,
        personName: person?.name ?? "Unknown",
        firstName: person?.firstName ?? "Someone",
        hue: person?.hue ?? "#5c6f73",
        projectId: commitment.projectId,
        projectName: project?.name ?? "Project",
        dueDate: commitment.dueDate,
        dueLabel: commitment.status === "done" ? `Closed ${formatDay(commitment.completedOn ?? commitment.dueDate)}` : duePhrase(commitment.dueDate, memory.today),
        state: snapshot.state,
        stateLabel: STATE_LABEL[snapshot.state],
        blocked: snapshot.blocked,
        blockerId: blocker?.id,
        blockerSummary: blocker?.summary,
        waitingOn: blocker?.waitingOn,
        daysPast: snapshot.daysPast,
        done: commitment.status === "done",
      };
    })
    .sort((a, b) => {
      const rank: Record<DeadlineState, number> = {
        overdue: 0,
        due_today: 1,
        due_soon: 2,
        upcoming: 3,
        kept_late: 4,
        kept: 5,
      };
      return rank[a.state] - rank[b.state] || a.dueDate.localeCompare(b.dueDate);
    });
}

export async function teamView() {
  const memory = await getStore();
  const world = worldOf(memory);
  const snapshots = snapshotAll(world.commitments, world.blockers, memory.today, memory.settings.reminderLeadDays);
  const metrics = deadlineMetrics(world.commitments, snapshots, world.blockers);
  const draftsWaiting = memory.drafts.filter((draft) => draft.status === "draft");
  return {
    asOf: memory.today,
    asOfLabel: formatDay(memory.today),
    settings: memory.settings,
    trackerMode: memory.trackerMode,
    trackerWarning: memory.trackerWarning,
    provider: selectProvider(),
    slackLive: slackIsLive(),
    metrics: {
      ...metrics,
      onTimePercent: Math.round(metrics.onTimeRate * 100),
      draftsWaiting: draftsWaiting.length,
      escalations: draftsWaiting.filter((draft) => draft.kind === "escalation").length,
    },
    rows: rowsFor(memory),
    load: loadByPerson(world, memory.today, memory.settings),
    projects: projectRollup(world, memory.today, memory.settings),
  };
}

export async function peopleView() {
  const memory = await getStore();
  const rows = rowsFor(memory);
  return memory.people
    .filter((person) => person.id !== "unassigned")
    .map((person) => {
      const mine = rows.filter((row) => row.personId === person.id);
      const kept = mine.filter((row) => row.state === "kept").length;
      const closedLate = mine.filter((row) => row.state === "kept_late").length;
      const pastDate = mine.filter((row) => row.state === "overdue").length;
      const blocked = mine.filter((row) => row.blocked).length;
      const universe = kept + closedLate + pastDate;
      const lead = person.leadId ? memory.people.find((item) => item.id === person.leadId) : undefined;
      return {
        ...person,
        leadName: person.leadId ? lead?.name ?? "Unknown" : "No one above",
        kept,
        closedLate,
        pastDate,
        blocked,
        open: mine.filter((row) => !row.done).length,
        onTimePercent: universe === 0 ? 100 : Math.round((kept / universe) * 100),
      };
    });
}

export async function personView(id: string) {
  const memory = await getStore();
  const person = memory.people.find((item) => item.id === id);
  if (!person) return null;
  const lead = person.leadId ? memory.people.find((item) => item.id === person.leadId) : undefined;
  const reports = memory.people.filter((item) => item.leadId === person.id);
  const rows = rowsFor(memory, id);
  const kept = rows.filter((row) => row.state === "kept").length;
  const closedLate = rows.filter((row) => row.state === "kept_late").length;
  const pastDate = rows.filter((row) => row.state === "overdue").length;
  const universe = kept + closedLate + pastDate;
  const blockers = memory.blockers
    .filter((blocker) => blocker.personId === id)
    .map((blocker) => ({
      ...blocker,
      projectName: memory.projects.find((project) => project.id === blocker.projectId)?.name ?? "Project",
      title: memory.commitments.find((commitment) => commitment.id === blocker.commitmentId)?.title ?? "Promise",
      open: !blocker.resolvedOn,
    }));
  const notes = memory.drafts.filter((draft) => draft.personId === id || draft.toPersonId === id).slice(0, 6);
  return {
    person,
    leadName: lead?.name ?? null,
    reports: reports.map((item) => ({ id: item.id, name: item.name, role: item.role })),
    rows,
    blockers,
    notes,
    kept,
    closedLate,
    pastDate,
    blocked: rows.filter((row) => row.blocked).length,
    onTimePercent: universe === 0 ? 100 : Math.round((kept / universe) * 100),
  };
}

export async function blockerBoard() {
  const memory = await getStore();
  const threshold = memory.settings.escalationAfterDays;
  const cards = memory.blockers
    .map((blocker) => {
      const raised = blocker.raisedOn;
      const end = blocker.resolvedOn ?? memory.today;
      const age = Math.max(0, Math.round((Date.parse(end) - Date.parse(raised)) / 86_400_000));
      const person = memory.people.find((item) => item.id === blocker.personId);
      const project = memory.projects.find((item) => item.id === blocker.projectId);
      const commitment = memory.commitments.find((item) => item.id === blocker.commitmentId);
      let column: "fresh" | "waiting" | "lead" | "resolved" = "resolved";
      if (!blocker.resolvedOn) {
        if (age >= threshold) column = "lead";
        else if (age <= 1) column = "fresh";
        else column = "waiting";
      }
      return {
        id: blocker.id,
        summary: blocker.summary,
        waitingOn: blocker.waitingOn,
        severity: blocker.severity,
        age,
        column,
        personName: person?.name ?? "Unknown",
        hue: person?.hue ?? "#5c6f73",
        projectName: project?.name ?? "Project",
        title: commitment?.title ?? "Promise",
        resolved: Boolean(blocker.resolvedOn),
      };
    })
    .sort((a, b) => b.age - a.age);

  return {
    threshold,
    columns: [
      { id: "fresh" as const, title: "Just raised", hint: "New in the last day" },
      { id: "waiting" as const, title: "Still waiting", hint: "Open, inside the lead window" },
      { id: "lead" as const, title: "Needs a lead", hint: `Open ${threshold} days or more` },
      { id: "resolved" as const, title: "Resolved", hint: "Cleared, kept for context" },
    ],
    cards,
  };
}

export async function reminderView() {
  const memory = await getStore();
  const decorate = (id: string) => memory.people.find((person) => person.id === id);
  const drafts = memory.drafts.map((draft) => ({
    ...draft,
    ownerName: decorate(draft.personId)?.name ?? "Someone",
    toName: decorate(draft.toPersonId)?.name ?? "Someone",
    title: memory.commitments.find((commitment) => commitment.id === draft.commitmentId)?.title ?? "Promise",
    projectName: memory.projects.find((project) => project.id === draft.projectId)?.name ?? "Project",
  }));
  return {
    settings: memory.settings,
    slackLive: slackIsLive(),
    drafts,
    sent: memory.sent.slice(0, 8),
  };
}

export async function reportView() {
  const memory = await getStore();
  return {
    report: await currentReport(),
    emails: memory.emails.slice(0, 3),
    notion: memory.notion.slice(0, 3),
    sheets: memory.sheets.slice(0, 3),
    providerReady: selectProvider(),
  };
}

export async function settingsView() {
  const memory = await getStore();
  return {
    settings: memory.settings,
    trackerMode: memory.trackerMode,
    trackerWarning: memory.trackerWarning,
    connections: {
      clickup: clickUpConfigured(),
      slack: slackIsLive(),
      gemini: Boolean(process.env.GEMINI_API_KEY),
      groq: Boolean(process.env.GROQ_API_KEY),
      openai: Boolean(process.env.OPENAI_API_KEY),
      notion: notionConfigured(),
      gmail: gmailConfigured(),
      sheets: sheetsConfigured(),
      provider: selectProvider(),
    },
  };
}

export function catalog() {
  return {
    name: "Team Accountability and Follow up",
    mode: "demo",
    endpoints: [
      { method: "GET", path: "/api/health" },
      { method: "POST", path: "/api/auth/login" },
      { method: "POST", path: "/api/auth/logout" },
      { method: "GET", path: "/api/audit" },
      { method: "GET", path: "/api/team" },
      { method: "GET", path: "/api/people" },
      { method: "GET", path: "/api/people/:id" },
      { method: "GET", path: "/api/commitments" },
      { method: "POST", path: "/api/commitments/:id/kept" },
      { method: "POST", path: "/api/commitments/:id/reopen" },
      { method: "GET", path: "/api/blockers" },
      { method: "POST", path: "/api/blockers" },
      { method: "POST", path: "/api/blockers/:id/resolve" },
      { method: "GET", path: "/api/deadlines" },
      { method: "POST", path: "/api/pipeline/run" },
      { method: "GET", path: "/api/reminders" },
      { method: "POST", path: "/api/reminders/:id/approve" },
      { method: "POST", path: "/api/reminders/:id/dismiss" },
      { method: "POST", path: "/api/reminders/approve-all" },
      { method: "GET", path: "/api/report" },
      { method: "POST", path: "/api/report" },
      { method: "POST", path: "/api/report/email" },
      { method: "POST", path: "/api/report/notion" },
      { method: "POST", path: "/api/report/sheet" },
      { method: "GET", path: "/api/settings" },
      { method: "PUT", path: "/api/settings" },
      { method: "POST", path: "/api/tracker/pull" },
      { method: "POST", path: "/api/tracker/reset" },
      { method: "GET", path: "/api/mcp" },
      { method: "POST", path: "/api/mcp" },
    ],
  };
}
