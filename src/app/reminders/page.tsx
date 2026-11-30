import { ReminderDesk } from "@/components/reminder-desk";
import { currentAccess } from "@/lib/session";
import { reminderView } from "@/lib/view";

export const dynamic = "force-dynamic";

export default async function RemindersPage() {
  const data = await reminderView();
  const access = await currentAccess();
  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs uppercase tracking-[0.16em] text-tide-700">Automated reminders</p>
        <h1 className="mt-1 font-display text-4xl text-ink md:text-5xl">Reminders</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
          Notes are drafts. Approve mode is the default, so nothing is sent until you click. The tone stays supportive on purpose.
        </p>
      </div>
      <ReminderDesk auto={data.settings.reminderAutoSend} slackLive={data.slackLive} drafts={data.drafts} sent={data.sent} locked={!access.canOperate} modeLocked={!access.canAdmin} />
    </div>
  );
}
