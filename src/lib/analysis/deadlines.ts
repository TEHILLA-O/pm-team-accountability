import { diffDays } from "@/lib/dates";
import type { Blocker, Commitment, CommitmentSnapshot, DeadlineState } from "@/lib/types";

export function openBlockerFor(commitmentId: string, blockers: Blocker[], today: string): Blocker | undefined {
  return blockers.find((blocker) => {
    if (blocker.commitmentId !== commitmentId || blocker.resolvedOn) return false;
    return blocker.raisedOn <= today;
  });
}

export function snapshotCommitment(
  commitment: Commitment,
  today: string,
  leadDays: number,
  blockers: Blocker[],
): CommitmentSnapshot {
  const daysUntilDue = diffDays(commitment.dueDate, today);
  const blocker = commitment.status === "done" ? undefined : openBlockerFor(commitment.id, blockers, today);
  let state: DeadlineState;
  if (commitment.status === "done") {
    state = (commitment.completedOn ?? today) <= commitment.dueDate ? "kept" : "kept_late";
  } else if (daysUntilDue < 0) {
    state = "overdue";
  } else if (daysUntilDue === 0) {
    state = "due_today";
  } else if (daysUntilDue <= leadDays) {
    state = "due_soon";
  } else {
    state = "upcoming";
  }

  return {
    id: commitment.id,
    state,
    blocked: Boolean(blocker),
    daysUntilDue,
    daysPast: daysUntilDue < 0 ? Math.abs(daysUntilDue) : 0,
    blockerAge: blocker ? diffDays(today, blocker.raisedOn) : undefined,
    blockerId: blocker?.id,
  };
}

export function snapshotAll(
  commitments: Commitment[],
  blockers: Blocker[],
  today: string,
  leadDays: number,
): CommitmentSnapshot[] {
  return commitments.map((commitment) => snapshotCommitment(commitment, today, leadDays, blockers));
}

export type DeadlineMetrics = {
  promises: number;
  kept: number;
  keptLate: number;
  pastDate: number;
  dueToday: number;
  dueSoon: number;
  ahead: number;
  blockers: number;
  onTimeRate: number;
};

export function deadlineMetrics(
  commitments: Commitment[],
  snapshots: CommitmentSnapshot[],
  blockers: Blocker[],
): DeadlineMetrics {
  const byId = new Map(snapshots.map((snapshot) => [snapshot.id, snapshot]));
  let kept = 0;
  let keptLate = 0;
  let pastDate = 0;
  let dueToday = 0;
  let dueSoon = 0;
  let ahead = 0;

  for (const commitment of commitments) {
    const snapshot = byId.get(commitment.id);
    if (!snapshot) continue;
    if (snapshot.state === "kept") kept += 1;
    else if (snapshot.state === "kept_late") keptLate += 1;
    else if (snapshot.state === "overdue") pastDate += 1;
    else if (snapshot.state === "due_today") dueToday += 1;
    else if (snapshot.state === "due_soon") dueSoon += 1;
    else ahead += 1;
  }

  const universe = kept + keptLate + pastDate;
  return {
    promises: commitments.length,
    kept,
    keptLate,
    pastDate,
    dueToday,
    dueSoon,
    ahead,
    blockers: blockers.filter((blocker) => !blocker.resolvedOn).length,
    onTimeRate: universe === 0 ? 1 : kept / universe,
  };
}

export function countsTowardRate(snapshot: CommitmentSnapshot): boolean {
  return snapshot.state === "kept" || snapshot.state === "kept_late" || snapshot.state === "overdue";
}
