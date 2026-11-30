import { addDays, diffDays } from "@/lib/dates";
import { deadlineMetrics, snapshotAll } from "@/lib/analysis/deadlines";
import type { Blocker, Commitment, Person, Project, Settings, WeeklyReport, World } from "@/lib/types";

export type ReportFacts = Omit<WeeklyReport, "headline" | "provider" | "celebrations" | "nextWeekFocus"> & {
  celebrations: string[];
  nextWeekFocus: string[];
};

function personNote(input: {
  firstName: string;
  kept: number;
  keptLate: number;
  pastDate: number;
  blocked: number;
  focusTitle?: string;
}): string {
  const { firstName, kept, keptLate, pastDate, blocked, focusTitle } = input;
  const named = focusTitle ? ` ${focusTitle} is the one to look at.` : "";
  if (pastDate === 0 && blocked === 0 && keptLate === 0) {
    if (kept === 0) return `${firstName} has nothing due yet. No action needed.`;
    return `${firstName} kept every dated promise in view. A quiet thank you is enough.`;
  }
  if (blocked > 0 && pastDate > 0) {
    return `${firstName} has a date that passed and is waiting on help.${named} Offer a hand before another reminder.`;
  }
  if (blocked > 0) {
    return `${firstName} is waiting on someone else.${named} Clearing that path matters more than a nudge.`;
  }
  if (pastDate > 0) {
    return focusTitle
      ? `${firstName} still has ${focusTitle} open. Ask what a smaller slice would look like.`
      : `${firstName} has ${pastDate === 1 ? "one promise past its date" : `${pastDate} promises past their dates`}. Ask what a smaller slice would look like.`;
  }
  return `${firstName} closed work after the date. Worth a kind look at what got in the way, then move on.`;
}

function suggestionFor(commitment: Commitment, daysPast: number, blocked: boolean): string {
  if (blocked && daysPast > 0) {
    return `Help clear the blocker on ${commitment.title}, then set a fresh date together.`;
  }
  if (blocked) {
    return `${commitment.title} is waiting on someone else. A short intro or a chase from the lead would help.`;
  }
  if (daysPast >= 5) {
    return `Split ${commitment.title} into a smaller first slice and agree a new date.`;
  }
  return `Ask ${commitment.title} for a new date, and whether the original scope still fits.`;
}

export function buildReportFacts(world: World, today: string, settings: Settings): ReportFacts {
  const snapshots = snapshotAll(world.commitments, world.blockers, today, settings.reminderLeadDays);
  const metrics = deadlineMetrics(world.commitments, snapshots, world.blockers);
  const byId = new Map(snapshots.map((snapshot) => [snapshot.id, snapshot]));
  const weekStart = addDays(today, -6);
  const projects = new Map(world.projects.map((project) => [project.id, project]));

  const people = world.people.map((person) => {
    const mine = world.commitments.filter((commitment) => commitment.personId === person.id);
    let kept = 0;
    let keptLate = 0;
    let pastDate = 0;
    let blocked = 0;
    let focusTitle: string | undefined;
    let focusRank = -1;
    for (const commitment of mine) {
      const snapshot = byId.get(commitment.id);
      if (!snapshot) continue;
      if (snapshot.state === "kept") kept += 1;
      else if (snapshot.state === "kept_late") keptLate += 1;
      else if (snapshot.state === "overdue") pastDate += 1;
      if (snapshot.blocked) blocked += 1;
      const rank = snapshot.daysPast * 10 + (snapshot.blocked ? 5 : 0);
      if (commitment.status === "open" && (snapshot.state === "overdue" || snapshot.blocked) && rank >= focusRank) {
        focusRank = rank;
        focusTitle = commitment.title;
      }
    }
    return {
      personId: person.id,
      name: person.name,
      kept,
      keptLate,
      pastDate,
      blocked,
      note: personNote({ firstName: person.firstName, kept, keptLate, pastDate, blocked, focusTitle }),
    };
  });

  const celebrations = world.commitments
    .filter((commitment) => {
      if (commitment.status !== "done" || !commitment.completedOn) return false;
      if (commitment.completedOn > commitment.dueDate) return false;
      return commitment.completedOn >= weekStart && commitment.completedOn <= today;
    })
    .sort((a, b) => (a.completedOn! < b.completedOn! ? 1 : -1))
    .map((commitment) => {
      const person = world.people.find((entry) => entry.id === commitment.personId);
      const project = projects.get(commitment.projectId);
      return `${person?.firstName ?? "Someone"} kept ${commitment.title} for ${project?.name ?? "a project"}.`;
    });

  const needsSupport = world.commitments
    .filter((commitment) => {
      const snapshot = byId.get(commitment.id);
      return snapshot && commitment.status === "open" && (snapshot.state === "overdue" || snapshot.blocked);
    })
    .map((commitment) => {
      const snapshot = byId.get(commitment.id)!;
      const person = world.people.find((entry) => entry.id === commitment.personId);
      return {
        commitmentId: commitment.id,
        personName: person?.name ?? "Unknown",
        commitment: commitment.title,
        daysPast: snapshot.daysPast,
        suggestion: suggestionFor(commitment, snapshot.daysPast, snapshot.blocked),
      };
    })
    .sort((a, b) => b.daysPast - a.daysPast);

  const blockers = world.blockers
    .filter((blocker) => !blocker.resolvedOn)
    .map((blocker) => ({
      summary: blocker.summary,
      waitingOn: blocker.waitingOn,
      daysOpen: Math.max(0, diffDays(today, blocker.raisedOn)),
      personName: world.people.find((person) => person.id === blocker.personId)?.name ?? "Unknown",
      projectName: projects.get(blocker.projectId)?.name ?? "Project",
    }))
    .sort((a, b) => b.daysOpen - a.daysOpen);

  const nextWeekFocus = focusLines(needsSupport, blockers, world.people);

  return {
    asOf: today,
    weekStart,
    weekEnd: today,
    onTimeRate: metrics.onTimeRate,
    kept: metrics.kept,
    keptLate: metrics.keptLate,
    pastDate: metrics.pastDate,
    openBlockers: metrics.blockers,
    celebrations: celebrations.slice(0, 4),
    people,
    needsSupport,
    blockers,
    nextWeekFocus,
  };
}

function focusLines(
  needsSupport: ReportFacts["needsSupport"],
  blockers: ReportFacts["blockers"],
  people: Person[],
): string[] {
  const lines: string[] = [];
  const oldestBlocker = blockers[0];
  if (oldestBlocker) {
    lines.push(`Clear the blocker for ${oldestBlocker.personName} on ${oldestBlocker.projectName} before adding new work.`);
  }
  for (const item of needsSupport) {
    if (lines.length >= 3) break;
    if (item.daysPast < 3) continue;
    const first = people.find((person) => person.name === item.personName)?.firstName ?? item.personName;
    lines.push(`Sit with ${first} on ${item.commitment} and agree a smaller next step.`);
  }
  if (lines.length === 0) {
    lines.push("Keep the current dates visible, and thank the people who closed work on time.");
  }
  return lines.slice(0, 3);
}

export function headlineFor(rate: number, pastDate: number): string {
  if (pastDate === 0) return "A clear week. Every dated promise in view was kept.";
  if (rate >= 0.8) return "A strong week. Most promises were kept, and the rest have a clear next step.";
  if (rate >= 0.6) return "A steady week, with a few promises that need a hand.";
  return "A heavier week. Several dates have passed, and the team needs help more than pressure.";
}

export function composeReport(
  facts: ReportFacts,
  narrative: {
    headline?: string;
    people?: Array<{ personId: string; note: string }>;
    celebrations?: string[];
    needsSupport?: Array<{ commitmentId: string; suggestion: string }>;
    nextWeekFocus?: string[];
  },
  provider: WeeklyReport["provider"],
  clean: (text: string, fallback: string) => string,
): WeeklyReport {
  const peopleNotes = new Map((narrative.people ?? []).map((item) => [item.personId, item.note]));
  const supportNotes = new Map((narrative.needsSupport ?? []).map((item) => [item.commitmentId, item.suggestion]));
  return {
    ...facts,
    provider,
    headline: clean(narrative.headline ?? "", headlineFor(facts.onTimeRate, facts.pastDate)),
    people: facts.people.map((person) => ({
      ...person,
      note: clean(peopleNotes.get(person.personId) ?? "", person.note),
    })),
    celebrations:
      narrative.celebrations && narrative.celebrations.length > 0
        ? narrative.celebrations.map((line, index) => clean(line, facts.celebrations[index] ?? line)).filter(Boolean)
        : facts.celebrations,
    needsSupport: facts.needsSupport.map((item) => ({
      ...item,
      suggestion: clean(supportNotes.get(item.commitmentId) ?? "", item.suggestion),
    })),
    nextWeekFocus:
      narrative.nextWeekFocus && narrative.nextWeekFocus.length > 0
        ? narrative.nextWeekFocus
            .map((line, index) => clean(line, facts.nextWeekFocus[index] ?? line))
            .filter(Boolean)
            .slice(0, 4)
        : facts.nextWeekFocus,
  };
}

export function reportFromRules(world: World, today: string, settings: Settings): WeeklyReport {
  const facts = buildReportFacts(world, today, settings);
  return composeReport(facts, { headline: headlineFor(facts.onTimeRate, facts.pastDate) }, "fallback", (_text, fallback) => fallback);
}

export function projectRollup(world: World, today: string, settings: Settings) {
  const snapshots = snapshotAll(world.commitments, world.blockers, today, settings.reminderLeadDays);
  const byId = new Map(snapshots.map((snapshot) => [snapshot.id, snapshot]));
  return world.projects.map((project) => {
    const rows = world.commitments.filter((commitment) => commitment.projectId === project.id);
    let pastDate = 0;
    let dueSoon = 0;
    let blocked = 0;
    let open = 0;
    for (const commitment of rows) {
      const snapshot = byId.get(commitment.id);
      if (!snapshot || commitment.status === "done") continue;
      open += 1;
      if (snapshot.state === "overdue") pastDate += 1;
      if (snapshot.state === "due_soon" || snapshot.state === "due_today") dueSoon += 1;
      if (snapshot.blocked) blocked += 1;
    }
    const tone = pastDate > 0 || blocked > 0 ? "Needs a hand" : dueSoon > 0 ? "Watch" : open > 0 ? "Steady" : "Quiet";
    return { ...project, open, pastDate, dueSoon, blocked, tone };
  });
}

export function loadByPerson(world: World, today: string, settings: Settings) {
  const snapshots = snapshotAll(world.commitments, world.blockers, today, settings.reminderLeadDays);
  const byId = new Map(snapshots.map((snapshot) => [snapshot.id, snapshot]));
  return world.people.map((person) => {
    const rows = world.commitments.filter((commitment) => commitment.personId === person.id);
    let open = 0;
    let pastDate = 0;
    for (const commitment of rows) {
      const snapshot = byId.get(commitment.id);
      if (!snapshot || commitment.status === "done") continue;
      open += 1;
      if (snapshot.state === "overdue") pastDate += 1;
    }
    return { personId: person.id, name: person.firstName, open, pastDate, hue: person.hue };
  });
}

export function openBlockers(blockers: Blocker[]): Blocker[] {
  return blockers.filter((blocker) => !blocker.resolvedOn);
}

export function personById(people: Person[], id: string): Person | undefined {
  return people.find((person) => person.id === id);
}

export function projectById(projects: Project[], id: string): Project | undefined {
  return projects.find((project) => project.id === id);
}

export function commitmentById(commitments: Commitment[], id: string): Commitment | undefined {
  return commitments.find((commitment) => commitment.id === id);
}
