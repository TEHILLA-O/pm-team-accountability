import { postSlackMessage, slackIsLive } from "@/lib/adapters/slack";
import { deadlineMetrics, snapshotAll } from "@/lib/analysis/deadlines";
import { applySendPolicy, planDrafts, withoutCurrentDrafts } from "@/lib/analysis/reminders";
import { buildReportFacts, composeReport, headlineFor, reportFromRules } from "@/lib/analysis/report";
import { completeJson, selectProvider } from "@/lib/ai/provider";
import { extractJson, ReminderRewriteSchema, ReportNarrativeSchema } from "@/lib/ai/schema";
import { cleanUserCopy } from "@/lib/copy";
import { messageBody, messageReason } from "@/lib/messages";
import { getStore, saveStore, uid, worldOf } from "@/lib/store";
import { MOCK_CHANNEL, type AiProviderName, type ReminderDraft, type WeeklyReport } from "@/lib/types";

export type PipelineResult = {
  asOf: string;
  pastDate: number;
  dueSoon: number;
  dueToday: number;
  blockers: number;
  onTimeRate: number;
  draftsCreated: number;
  escalationsCreated: number;
  autoSent: number;
  warning: string | null;
  provider: AiProviderName;
};

function channelName(): string {
  return slackIsLive() ? "Live Slack channel" : MOCK_CHANNEL;
}

export async function runPipeline(): Promise<PipelineResult> {
  const memory = await getStore();
  const today = memory.today;
  const world = worldOf(memory);
  const snapshots = snapshotAll(world.commitments, world.blockers, today, memory.settings.reminderLeadDays);
  const metrics = deadlineMetrics(world.commitments, snapshots, world.blockers);
  const planned = withoutCurrentDrafts(
    planDrafts(world.commitments, snapshots, world.people, memory.settings.escalationAfterDays),
    memory.drafts,
    today,
  );

  const created: ReminderDraft[] = planned.map((plan) => {
    const owner = world.people.find((person) => person.id === plan.personId)!;
    const recipient = world.people.find((person) => person.id === plan.toPersonId) ?? owner;
    const commitment = world.commitments.find((item) => item.id === plan.commitmentId)!;
    const project = world.projects.find((item) => item.id === plan.projectId)!;
    const blocker = world.blockers.find((item) => item.id === snapshots.find((snapshot) => snapshot.id === plan.commitmentId)?.blockerId);
    return {
      id: uid("draft"),
      kind: plan.kind,
      commitmentId: plan.commitmentId,
      personId: plan.personId,
      toPersonId: plan.toPersonId,
      projectId: plan.projectId,
      channel: channelName(),
      body: messageBody({ plan, owner, recipient, commitment, project, blocker }),
      reason: messageReason(plan),
      status: "draft",
      createdOn: today,
    };
  });

  let provider: AiProviderName = "fallback";
  if (created.length > 0 && selectProvider() !== "fallback") {
    try {
      const prompt = [
        "Rewrite each reminder so it stays kind, specific, and short.",
        "Keep the same commitmentId and kind.",
        "Do not add new commitments.",
        JSON.stringify(
          created.map((draft) => ({
            commitmentId: draft.commitmentId,
            kind: draft.kind,
            reason: draft.reason,
            current: draft.body,
          })),
        ),
        'Return {"messages":[{"commitmentId":"","kind":"nudge","body":""}]}',
      ].join("\n");
      const completion = await completeJson(prompt);
      const parsed = ReminderRewriteSchema.parse(extractJson(completion.text));
      provider = completion.provider;
      for (const message of parsed.messages) {
        const draft = created.find((item) => item.commitmentId === message.commitmentId && item.kind === message.kind);
        if (!draft) continue;
        draft.body = cleanUserCopy(message.body, draft.body);
      }
    } catch {
      provider = "fallback";
    }
  }

  const policy = applySendPolicy(created, {
    autoSend: memory.settings.reminderAutoSend,
    slackLive: slackIsLive(),
  });

  let autoSent = 0;
  let warning = policy.warning;
  for (const draft of policy.drafts) {
    if (draft.status === "sent") {
      const sent = await postSlackMessage(draft.body);
      if (!sent.ok) {
        draft.status = "draft";
        warning = sent.error;
      } else {
        draft.sentOn = today;
        autoSent += 1;
        const recipient = world.people.find((person) => person.id === draft.toPersonId);
        memory.sent.unshift({
          id: uid("sent"),
          draftId: draft.id,
          channel: draft.channel,
          body: draft.body,
          toName: recipient?.name ?? "Team",
          sentOn: today,
          mocked: sent.mocked,
        });
      }
    }
    memory.drafts.unshift(draft);
  }

  await saveStore();
  return {
    asOf: today,
    pastDate: metrics.pastDate,
    dueSoon: metrics.dueSoon,
    dueToday: metrics.dueToday,
    blockers: metrics.blockers,
    onTimeRate: metrics.onTimeRate,
    draftsCreated: policy.drafts.length,
    escalationsCreated: policy.drafts.filter((draft) => draft.kind === "escalation").length,
    autoSent,
    warning,
    provider,
  };
}

export async function currentReport(options?: { persist?: boolean }): Promise<WeeklyReport> {
  const memory = await getStore();
  if (!memory.report || memory.report.asOf !== memory.today) {
    memory.report = reportFromRules(worldOf(memory), memory.today, memory.settings);
    if (options?.persist) await saveStore();
  }
  return memory.report;
}

export async function refreshReport(): Promise<WeeklyReport> {
  const memory = await getStore();
  const world = worldOf(memory);
  const facts = buildReportFacts(world, memory.today, memory.settings);
  const fallback = headlineFor(facts.onTimeRate, facts.pastDate);
  if (selectProvider() === "fallback") {
    memory.report = composeReport(facts, { headline: fallback }, "fallback", (_text, safe) => safe);
    await saveStore();
    return memory.report;
  }

  try {
    const prompt = [
      "Write the narrative for this weekly accountability report.",
      "Keep every personId and commitmentId.",
      "Suggestions should offer help, a smaller slice, or a new date.",
      JSON.stringify({
        onTimeRate: Math.round(facts.onTimeRate * 100),
        pastDate: facts.pastDate,
        people: facts.people,
        celebrations: facts.celebrations,
        needsSupport: facts.needsSupport,
        blockers: facts.blockers,
        nextWeekFocus: facts.nextWeekFocus,
      }),
      'Return {"headline":"","people":[{"personId":"","note":""}],"celebrations":[""],"needsSupport":[{"commitmentId":"","suggestion":""}],"nextWeekFocus":[""]}',
    ].join("\n");
    const completion = await completeJson(prompt);
    const narrative = ReportNarrativeSchema.parse(extractJson(completion.text));
    memory.report = composeReport(facts, narrative, completion.provider, cleanUserCopy);
  } catch {
    memory.report = composeReport(facts, { headline: fallback }, "fallback", (_text, safe) => safe);
  }
  await saveStore();
  return memory.report;
}
