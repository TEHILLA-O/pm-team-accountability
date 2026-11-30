import { formatDay } from "@/lib/dates";
import type { PlannedDraft } from "@/lib/analysis/reminders";
import type { Blocker, Commitment, Person, Project } from "@/lib/types";

export type MessageContext = {
  plan: PlannedDraft;
  owner: Person;
  recipient: Person;
  commitment: Commitment;
  project: Project;
  blocker?: Blocker;
};

export function messageBody(input: MessageContext): string {
  const { plan, owner, recipient, commitment, project, blocker } = input;
  const due = formatDay(commitment.dueDate);
  if (plan.kind === "nudge") {
    if (plan.reason === "blocked" && blocker) {
      return `Hi ${owner.firstName}. ${commitment.title} for ${project.name} is waiting on ${blocker.waitingOn}. ${blocker.summary} No rush to pretend it is done. Tell us if you need a different kind of help.`;
    }
    if (plan.reason === "due_today") {
      return `Hi ${owner.firstName}. ${commitment.title} for ${project.name} is the date you set, ${due}. If it is ready, lovely. If something moved, send a new date or a blocker and we will help.`;
    }
    if (plan.reason === "due_soon") {
      return `Hi ${owner.firstName}. A quiet reminder that ${commitment.title} for ${project.name} is coming up on ${due}. If the shape of the work changed, say so early and we can adjust with you.`;
    }
    const wait = blocker ? ` You are also waiting on ${blocker.waitingOn}.` : "";
    const age = plan.daysPast === 1 ? "1 day past" : `${plan.daysPast} days past`;
    return `Hi ${owner.firstName}. ${commitment.title} for ${project.name} is ${age} the date you set (${due}).${wait} Share a new date or a blocker and the team will help. You are not in trouble.`;
  }

  if (recipient.id === owner.id) {
    return `Hi ${owner.firstName}. ${commitment.title} for ${project.name} is still open and there is no lead above you. This is a quiet flag on your own list, ${plan.daysPast} days past ${due}. A smaller slice or a new date would be enough.`;
  }

  if (plan.reason === "escalate_blocker" && blocker) {
    const age = plan.blockerAge === 1 ? "1 day" : `${plan.blockerAge ?? 0} days`;
    return `Hi ${recipient.firstName}. ${owner.firstName} is blocked on ${commitment.title} for ${project.name}. Waiting on ${blocker.waitingOn}. Open for ${age}. A short assist would help more than another reminder. This is not a mark against ${owner.firstName}.`;
  }

  const age = plan.daysPast === 1 ? "1 day" : `${plan.daysPast} days`;
  const wait = blocker ? ` There is also a blocker: ${blocker.summary}` : "";
  return `Hi ${recipient.firstName}. ${owner.firstName} still has ${commitment.title} open for ${project.name}, ${age} past the date they set.${wait} This is a quiet flag so you can offer help, time, or a smaller slice. Nothing here is a mark against ${owner.firstName}.`;
}

export function messageReason(plan: PlannedDraft): string {
  if (plan.kind === "escalation" && plan.reason === "escalate_blocker") {
    return "Unresolved blocker";
  }
  if (plan.kind === "escalation") {
    return "Past the lead window";
  }
  if (plan.reason === "blocked") return "Waiting on someone";
  if (plan.reason === "due_today") return "Due today";
  if (plan.reason === "due_soon") return "Coming up";
  return "Date has passed";
}
