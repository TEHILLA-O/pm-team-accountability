import { SettingsForm } from "@/components/settings-form";
import { settingsView } from "@/lib/view";

export const dynamic = "force-dynamic";

export default function SettingsPage() {
  const data = settingsView();
  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs uppercase tracking-[0.16em] text-tide-700">Rules</p>
        <h1 className="mt-1 font-display text-4xl text-ink md:text-5xl">Settings</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
          Escalation waits a few days so a slip can be fixed quietly. Auto mode defaults to off.
        </p>
      </div>
      <SettingsForm
        escalationAfterDays={data.settings.escalationAfterDays}
        reminderLeadDays={data.settings.reminderLeadDays}
        reminderAutoSend={data.settings.reminderAutoSend}
        trackerMode={data.trackerMode}
        trackerWarning={data.trackerWarning}
        connections={data.connections}
      />
    </div>
  );
}
