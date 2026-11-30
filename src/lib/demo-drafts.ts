import { snapshotAll } from "@/lib/analysis/deadlines";
import { planDrafts } from "@/lib/analysis/reminders";
import { messageBody, messageReason } from "@/lib/messages";
import { MOCK_CHANNEL, type ReminderDraft, type Settings, type World } from "@/lib/types";

export function demoDrafts(world: World, today: string, settings: Settings): ReminderDraft[] {
  const snapshots = snapshotAll(world.commitments, world.blockers, today, settings.reminderLeadDays);
  return planDrafts(world.commitments, snapshots, world.people, settings.escalationAfterDays).map((plan, index) => {
    const owner = world.people.find((person) => person.id === plan.personId)!;
    const recipient = world.people.find((person) => person.id === plan.toPersonId) ?? owner;
    const commitment = world.commitments.find((item) => item.id === plan.commitmentId)!;
    const project = world.projects.find((item) => item.id === plan.projectId)!;
    const blocker = world.blockers.find((item) => item.id === snapshots.find((snapshot) => snapshot.id === plan.commitmentId)?.blockerId);
    return {
      id: `seed_${plan.kind}_${plan.commitmentId}_${index}`,
      kind: plan.kind,
      commitmentId: plan.commitmentId,
      personId: plan.personId,
      toPersonId: plan.toPersonId,
      projectId: plan.projectId,
      channel: MOCK_CHANNEL,
      body: messageBody({ plan, owner, recipient, commitment, project, blocker }),
      reason: messageReason(plan),
      status: "draft",
      createdOn: today,
    };
  });
}
