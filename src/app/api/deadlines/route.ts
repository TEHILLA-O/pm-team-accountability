import { deadlineMetrics, snapshotAll } from "@/lib/analysis/deadlines";
import { readJson } from "@/lib/http";
import { getStore } from "@/lib/store";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export function GET(request: Request) {
  return readJson(request, async () => {
    const memory = await getStore();
    const snapshots = snapshotAll(memory.commitments, memory.blockers, memory.today, memory.settings.reminderLeadDays);
    return {
      asOf: memory.today,
      escalationAfterDays: memory.settings.escalationAfterDays,
      reminderLeadDays: memory.settings.reminderLeadDays,
      metrics: deadlineMetrics(memory.commitments, snapshots, memory.blockers),
      snapshots,
    };
  });
}
