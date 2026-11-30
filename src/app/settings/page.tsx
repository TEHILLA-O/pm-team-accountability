import { SettingsForm } from "@/components/settings-form";
import { formatDayWithYear } from "@/lib/dates";
import { recentAudit } from "@/lib/audit";
import { currentAccess } from "@/lib/session";
import { settingsView } from "@/lib/view";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const data = await settingsView();
  const access = await currentAccess();
  const audit = access.canAdmin ? await recentAudit(8) : [];
  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs uppercase tracking-[0.16em] text-tide-700">Rules</p>
        <h1 className="mt-1 font-display text-4xl text-ink md:text-5xl">Settings</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
          Escalation waits a few days so a slip can be fixed quietly. Auto mode defaults to off.
        </p>
      </div>
      {!access.canAdmin ? (
        <p className="rounded-2xl bg-[#f8efe3] px-4 py-3 text-sm leading-6 text-ink">Only an admin can change these rules.</p>
      ) : null}
      <SettingsForm
        escalationAfterDays={data.settings.escalationAfterDays}
        reminderLeadDays={data.settings.reminderLeadDays}
        reminderAutoSend={data.settings.reminderAutoSend}
        trackerMode={data.trackerMode}
        trackerWarning={data.trackerWarning}
        connections={data.connections}
        locked={!access.canAdmin}
      />
      {access.canAdmin ? (
        <section className="rounded-card bg-card p-5 shadow-card">
          <h2 className="font-display text-2xl">Audit log</h2>
          {audit.length === 0 ? <p className="mt-3 text-sm text-muted">No sensitive actions yet.</p> : null}
          <ul className="mt-3 space-y-2">
            {audit.map((entry) => (
              <li key={entry.id} className="text-sm leading-6 text-muted">
                <span className="text-ink">{entry.action.replaceAll("_", " ")}</span> · {entry.actor} · {formatDayWithYear(entry.at.slice(0, 10))} {entry.at.slice(11, 16)}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
