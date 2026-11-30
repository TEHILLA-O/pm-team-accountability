import { describe, expect, it } from "vitest";
import { mapClickUpTask } from "@/lib/adapters/clickup";
import { deadlineMetrics, snapshotAll, snapshotCommitment } from "@/lib/analysis/deadlines";
import { applySendPolicy, planDrafts, withoutCurrentDrafts } from "@/lib/analysis/reminders";
import { buildReportFacts, composeReport, headlineFor } from "@/lib/analysis/report";
import { extractJson, ReportNarrativeSchema } from "@/lib/ai/schema";
import { selectProvider } from "@/lib/ai/provider";
import { cleanUserCopy, hasDash, isPunitive } from "@/lib/copy";
import { addDays, diffDays, startOfWeek } from "@/lib/dates";
import { mcpToolNames, handleMcp } from "@/lib/mcp";
import { messageBody } from "@/lib/messages";
import { buildWorld, demoSettings } from "@/lib/seed";
import type { Commitment, Person, ReminderDraft } from "@/lib/types";

const TODAY = "2026-11-30";

function worldAt(today = TODAY) {
  const world = buildWorld(today);
  const settings = demoSettings();
  const snapshots = snapshotAll(world.commitments, world.blockers, today, settings.reminderLeadDays);
  return { world, settings, snapshots, metrics: deadlineMetrics(world.commitments, snapshots, world.blockers) };
}

describe("dates", () => {
  it("counts calendar days across a month boundary", () => {
    expect(addDays("2026-11-30", 1)).toBe("2026-12-01");
    expect(diffDays("2026-12-01", "2026-11-30")).toBe(1);
    expect(diffDays("2026-11-25", "2026-11-30")).toBe(-5);
  });

  it("starts the week on Monday", () => {
    expect(startOfWeek("2026-11-30")).toBe("2026-11-30");
    expect(startOfWeek("2026-12-01")).toBe("2026-11-30");
  });
});

describe("deadline monitoring", () => {
  it("keeps the seeded studio near a 67 percent on time record", () => {
    const { metrics } = worldAt();
    expect(metrics.promises).toBe(30);
    expect(metrics.kept).toBe(12);
    expect(metrics.keptLate).toBe(1);
    expect(metrics.pastDate).toBe(5);
    expect(metrics.dueToday).toBe(2);
    expect(metrics.dueSoon).toBe(3);
    expect(metrics.blockers).toBe(2);
    expect(Math.round(metrics.onTimeRate * 100)).toBe(67);
  });

  it("does not treat a promise due today as past date", () => {
    const { snapshots, world } = worldAt();
    const dueToday = snapshots.find((snapshot) => snapshot.id === "c19");
    expect(dueToday?.state).toBe("due_today");
    expect(dueToday?.daysPast).toBe(0);
    const done = world.commitments.find((item) => item.id === "c1")!;
    const kept = snapshotCommitment(done, TODAY, 2, world.blockers);
    expect(kept.state).toBe("kept");
  });

  it("leaves future promises out of the on time rate", () => {
    const { snapshots } = worldAt();
    const future = snapshots.find((snapshot) => snapshot.id === "c24");
    expect(future?.state).toBe("upcoming");
    expect(["kept", "kept_late", "overdue"]).not.toContain(future?.state);
  });
});

describe("reminders and escalation", () => {
  it("drafts a kind note for near dates and a lead flag only after the window", () => {
    const { world, settings, snapshots } = worldAt();
    const planned = planDrafts(world.commitments, snapshots, world.people, settings.escalationAfterDays);
    expect(planned.filter((item) => item.kind === "nudge")).toHaveLength(10);
    const escalations = planned.filter((item) => item.kind === "escalation");
    expect(escalations).toHaveLength(3);
    expect(escalations.find((item) => item.commitmentId === "c16")?.toPersonId).toBe("amara");
    expect(escalations.find((item) => item.commitmentId === "c17")?.toPersonId).toBe("amara");
    expect(escalations.find((item) => item.commitmentId === "c18")?.toPersonId).toBe("lena");
    expect(escalations.some((item) => item.commitmentId === "c15")).toBe(false);
  });

  it("escalates an unresolved blocker even when the date is still ahead", () => {
    const person: Person = {
      id: "sam",
      name: "Sam River",
      firstName: "Sam",
      role: "Designer",
      email: "sam.river@northline.example",
      slackHandle: "@sam",
      leadId: "lead",
      hue: "#333333",
    };
    const lead: Person = { ...person, id: "lead", name: "Lead Example", firstName: "Lead", leadId: null };
    const commitment: Commitment = {
      id: "future",
      title: "Future illustration",
      personId: "sam",
      projectId: "harbor",
      dueDate: addDays(TODAY, 10),
      promisedOn: TODAY,
      status: "open",
      clickupTaskId: "cu_future",
    };
    const snapshots = snapshotAll(
      [commitment],
      [
        {
          id: "block",
          commitmentId: "future",
          personId: "sam",
          projectId: "harbor",
          summary: "Waiting on a license.",
          waitingOn: "Legal",
          severity: "medium",
          raisedOn: addDays(TODAY, -4),
        },
      ],
      TODAY,
      2,
    );
    const planned = planDrafts([commitment], snapshots, [person, lead], 3);
    expect(planned.find((item) => item.kind === "escalation")?.reason).toBe("escalate_blocker");
    expect(planned.find((item) => item.kind === "escalation")?.toPersonId).toBe("lead");
  });

  it("keeps a lead flag with the delivery lead when nobody sits above them", () => {
    const person: Person = {
      id: "amara",
      name: "Amara Cole",
      firstName: "Amara",
      role: "Delivery lead",
      email: "amara.cole@northline.example",
      slackHandle: "@amara",
      leadId: null,
      hue: "#1f7a72",
    };
    const commitment: Commitment = {
      id: "own",
      title: "Capacity review",
      personId: "amara",
      projectId: "lumen",
      dueDate: addDays(TODAY, -5),
      promisedOn: addDays(TODAY, -12),
      status: "open",
      clickupTaskId: "cu_own",
    };
    const snapshots = snapshotAll([commitment], [], TODAY, 2);
    const planned = planDrafts([commitment], snapshots, [person], 3);
    expect(planned.find((item) => item.kind === "escalation")?.toPersonId).toBe("amara");
  });

  it("does not draft a second note while a current one is still open", () => {
    const { world, settings, snapshots } = worldAt();
    const planned = planDrafts(world.commitments, snapshots, world.people, settings.escalationAfterDays);
    const existing: ReminderDraft[] = planned.map((item) => ({
      id: item.commitmentId + item.kind,
      kind: item.kind,
      commitmentId: item.commitmentId,
      personId: item.personId,
      toPersonId: item.toPersonId,
      projectId: item.projectId,
      channel: "#delivery",
      body: "Hi there. This is a kind note about the promise.",
      reason: "Date has passed",
      status: "draft",
      createdOn: TODAY,
    }));
    expect(withoutCurrentDrafts(planned, existing, TODAY)).toHaveLength(0);
    existing[0]!.status = "dismissed";
    expect(withoutCurrentDrafts(planned, existing, TODAY).some((item) => item.commitmentId === existing[0]!.commitmentId && item.kind === existing[0]!.kind)).toBe(true);
  });

  it("keeps auto mode from posting to a live Slack channel", () => {
    const off = applySendPolicy([{ status: "draft" as const }], { autoSend: false, slackLive: false });
    expect(off.drafts[0]?.status).toBe("draft");
    expect(off.autoSent).toBe(0);
    const mockAuto = applySendPolicy([{ status: "draft" as const }], { autoSend: true, slackLive: false });
    expect(mockAuto.drafts[0]?.status).toBe("sent");
    expect(mockAuto.autoSent).toBe(1);
    const live = applySendPolicy([{ status: "draft" as const }], { autoSend: true, slackLive: true });
    expect(live.drafts[0]?.status).toBe("draft");
    expect(live.autoSent).toBe(0);
    expect(live.warning).toMatch(/approve/);
  });
});

describe("supportive copy", () => {
  it("keeps seed text, reminders, and the report free of blame and dashes", () => {
    const { world, settings, snapshots } = worldAt();
    const texts: string[] = [];
    for (const person of world.people) texts.push(person.name, person.role, person.email);
    for (const project of world.projects) texts.push(project.name, project.client, project.summary);
    for (const commitment of world.commitments) texts.push(commitment.title);
    for (const blocker of world.blockers) texts.push(blocker.summary, blocker.waitingOn);
    const planned = planDrafts(world.commitments, snapshots, world.people, settings.escalationAfterDays);
    for (const plan of planned) {
      const owner = world.people.find((person) => person.id === plan.personId)!;
      const recipient = world.people.find((person) => person.id === plan.toPersonId)!;
      const commitment = world.commitments.find((item) => item.id === plan.commitmentId)!;
      const project = world.projects.find((item) => item.id === plan.projectId)!;
      const blocker = world.blockers.find((item) => !item.resolvedOn && item.commitmentId === plan.commitmentId);
      texts.push(messageBody({ plan, owner, recipient, commitment, project, blocker }));
    }
    const facts = buildReportFacts(world, TODAY, settings);
    texts.push(headlineFor(facts.onTimeRate, facts.pastDate));
    texts.push(...facts.celebrations, ...facts.nextWeekFocus);
    texts.push(...facts.people.map((person) => person.note));
    texts.push(...facts.needsSupport.map((item) => item.suggestion));
    texts.push(...facts.blockers.flatMap((item) => [item.summary, item.waitingOn]));
    for (const text of texts) {
      expect(hasDash(text), text).toBe(false);
      expect(isPunitive(text), text).toBe(false);
    }
  });

  it("drops a punitive model line and scrubs a dashed one", () => {
    expect(cleanUserCopy("A check-in — kindly done", "Safe line.")).toBe("A check in, kindly done");
    expect(cleanUserCopy("This is a failure of the team", "Safe line.")).toBe("Safe line.");
  });
});

describe("weekly report", () => {
  it("celebrates work kept in the last seven days and asks for help on the rest", () => {
    const { world, settings } = worldAt();
    const facts = buildReportFacts(world, TODAY, settings);
    expect(facts.weekStart).toBe("2026-11-24");
    expect(facts.celebrations.length).toBeGreaterThan(0);
    expect(facts.needsSupport[0]?.daysPast).toBeGreaterThanOrEqual(facts.needsSupport.at(-1)?.daysPast ?? 0);
    expect(facts.nextWeekFocus.length).toBeGreaterThan(0);
    expect(headlineFor(0.67, 5)).toMatch(/steady/i);
  });

  it("keeps computed counts when a narrative is merged", () => {
    const { world, settings } = worldAt();
    const facts = buildReportFacts(world, TODAY, settings);
    const report = composeReport(
      facts,
      { headline: "A steady week, with care.", people: [{ personId: "mateo", note: "Mateo could use a smaller slice." }] },
      "fallback",
      cleanUserCopy,
    );
    expect(report.kept).toBe(facts.kept);
    expect(report.pastDate).toBe(facts.pastDate);
    expect(report.people.find((person) => person.personId === "mateo")?.note).toMatch(/smaller slice/);
    expect(report.people.find((person) => person.personId === "amara")?.note.length).toBeGreaterThan(0);
  });
});

describe("providers and adapters", () => {
  it("prefers a configured key and otherwise stays on the rule based path", () => {
    expect(selectProvider({})).toBe("fallback");
    expect(selectProvider({ GROQ_API_KEY: "g", OPENAI_API_KEY: "o" })).toBe("groq");
    expect(selectProvider({ GEMINI_API_KEY: "g", GROQ_API_KEY: "q" })).toBe("gemini");
    expect(selectProvider({ AI_PROVIDER: "openai" })).toBe("fallback");
    expect(selectProvider({ AI_PROVIDER: "fallback", OPENAI_API_KEY: "o" })).toBe("fallback");
  });

  it("maps ClickUp status and due dates", () => {
    const mapped = mapClickUpTask({
      id: "abc",
      name: "Ship the empty states",
      due_date: String(Date.parse("2026-12-02T00:00:00Z")),
      status: { status: "Closed", type: "closed" },
      assignees: [{ email: "priya.shah@northline.example" }],
    });
    expect(mapped.status).toBe("done");
    expect(mapped.dueDate).toBe("2026-12-02");
    expect(mapped.assigneeEmail).toBe("priya.shah@northline.example");
  });

  it("rejects a narrative that is missing its shape", () => {
    expect(ReportNarrativeSchema.safeParse({ headline: "Too short" }).success).toBe(false);
    expect(extractJson('sure {"headline":"A steady week for the team."} thanks')).toMatchObject({
      headline: "A steady week for the team.",
    });
  });
});

describe("mcp", () => {
  it("lists the workflow tools and refuses an unconfirmed send", async () => {
    expect(mcpToolNames()).toContain("run_deadline_check");
    expect(mcpToolNames()).toContain("weekly_report");
    const response = await handleMcp(
      { jsonrpc: "2.0", id: 4, method: "tools/call", params: { name: "approve_reminder", arguments: { id: "draft_1", confirm: false } } },
      {
        listCommitments: () => [],
        runCheck: async () => ({}),
        listBlockers: () => [],
        listDrafts: () => [],
        weeklyReport: () => ({}),
        personSummary: () => null,
        approveReminder: async () => ({ ok: true }),
      },
    );
    const body = response.body as { result: { isError: boolean; content: Array<{ text: string }> } };
    expect(body.result.isError).toBe(true);
    expect(body.result.content[0]?.text).toMatch(/confirm/);
  });
});
