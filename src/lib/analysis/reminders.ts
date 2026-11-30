import { diffDays } from "@/lib/dates";
import type { Commitment, CommitmentSnapshot, Person, ReminderDraft } from "@/lib/types";

export type NudgeReason = "past_date" | "due_today" | "due_soon" | "blocked";
export type EscalationReason = "escalate_date" | "escalate_blocker";

export type PlannedDraft = {
  kind: "nudge" | "escalation";
  commitmentId: string;
  personId: string;
  toPersonId: string;
  projectId: string;
  reason: NudgeReason | EscalationReason;
  daysPast: number;
  blockerAge?: number;
};

export function planDrafts(
  commitments: Commitment[],
  snapshots: CommitmentSnapshot[],
  people: Person[],
  escalationAfterDays: number,
): PlannedDraft[] {
  const peopleById = new Map(people.map((person) => [person.id, person]));
  const commitmentById = new Map(commitments.map((commitment) => [commitment.id, commitment]));
  const planned: PlannedDraft[] = [];

  for (const snapshot of snapshots) {
    const commitment = commitmentById.get(snapshot.id);
    if (!commitment || commitment.status === "done") continue;
    const person = peopleById.get(commitment.personId);
    if (!person) continue;

    const needsNudge =
      snapshot.blocked ||
      snapshot.state === "overdue" ||
      snapshot.state === "due_today" ||
      snapshot.state === "due_soon";

    if (needsNudge) {
      let reason: NudgeReason;
      if (snapshot.blocked && snapshot.state !== "overdue") reason = "blocked";
      else if (snapshot.state === "overdue") reason = "past_date";
      else if (snapshot.state === "due_today") reason = "due_today";
      else reason = "due_soon";

      planned.push({
        kind: "nudge",
        commitmentId: commitment.id,
        personId: person.id,
        toPersonId: person.id,
        projectId: commitment.projectId,
        reason,
        daysPast: snapshot.daysPast,
        blockerAge: snapshot.blockerAge,
      });
    }

    const dateEscalation = snapshot.daysPast >= escalationAfterDays;
    const blockerEscalation = snapshot.blocked && (snapshot.blockerAge ?? 0) >= escalationAfterDays;
    if (dateEscalation || blockerEscalation) {
      planned.push({
        kind: "escalation",
        commitmentId: commitment.id,
        personId: person.id,
        toPersonId: person.leadId ?? person.id,
        projectId: commitment.projectId,
        reason: dateEscalation ? "escalate_date" : "escalate_blocker",
        daysPast: snapshot.daysPast,
        blockerAge: snapshot.blockerAge,
      });
    }
  }

  return planned;
}

export function draftIsCurrent(draft: ReminderDraft, today: string): boolean {
  if (draft.status === "dismissed") return false;
  return diffDays(today, draft.createdOn) < 7;
}

export function withoutCurrentDrafts(planned: PlannedDraft[], existing: ReminderDraft[], today: string): PlannedDraft[] {
  return planned.filter((item) => {
    return !existing.some((draft) => {
      return (
        draftIsCurrent(draft, today) &&
        draft.commitmentId === item.commitmentId &&
        draft.kind === item.kind &&
        draft.toPersonId === item.toPersonId
      );
    });
  });
}

export function applySendPolicy<T extends { status: ReminderDraft["status"] }>(
  drafts: T[],
  options: { autoSend: boolean; slackLive: boolean },
): { drafts: T[]; autoSent: number; warning: string | null } {
  if (!options.autoSend) {
    return { drafts, autoSent: 0, warning: null };
  }
  if (options.slackLive) {
    return {
      drafts,
      autoSent: 0,
      warning: "Auto mode is on, and live Slack still waits for an approve click.",
    };
  }
  let autoSent = 0;
  const next = drafts.map((draft) => {
    if (draft.status !== "draft") return draft;
    autoSent += 1;
    return { ...draft, status: "sent" as const };
  });
  return { drafts: next, autoSent, warning: null };
}
