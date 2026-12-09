"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ModeToggle } from "@/components/mode-toggle";

type Connections = {
  clickup: boolean;
  slack: boolean;
  gemini: boolean;
  groq: boolean;
  openai: boolean;
  notion: boolean;
  gmail: boolean;
  sheets: boolean;
  provider: string;
};

export function SettingsForm({
  escalationAfterDays,
  reminderLeadDays,
  reminderAutoSend,
  trackerMode,
  trackerWarning,
  connections,
  locked = false,
}: {
  escalationAfterDays: number;
  reminderLeadDays: number;
  reminderAutoSend: boolean;
  trackerMode: "mock" | "clickup";
  trackerWarning: string | null;
  connections: Connections;
  locked?: boolean;
}) {
  const router = useRouter();
  const [days, setDays] = useState(escalationAfterDays);
  const [leadDays, setLeadDays] = useState(reminderLeadDays);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (locked) return;
    setBusy(true);
    const response = await fetch("/api/settings", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ escalationAfterDays: days, reminderLeadDays: leadDays }),
    });
    setBusy(false);
    setNote(response.ok ? "Settings saved. The next check will use them." : "Those settings did not save.");
    router.refresh();
  }

  async function pull() {
    if (locked) return;
    setBusy(true);
    const response = await fetch("/api/tracker/pull", { method: "POST" });
    const data = (await response.json()) as { error?: string; count?: number };
    setBusy(false);
    setNote(response.ok ? `Pulled ${data.count ?? 0} tasks from ClickUp.` : (data.error ?? "ClickUp did not respond."));
    router.refresh();
  }

  async function reset() {
    if (locked) return;
    setBusy(true);
    await fetch("/api/tracker/reset", { method: "POST" });
    setBusy(false);
    setNote("Demo studio data is back.");
    router.refresh();
  }

  const providerLabel =
    connections.provider === "fallback" ? "Rule based" : connections.provider === "gemini" ? "Gemini" : connections.provider === "groq" ? "Groq" : "OpenAI";

  return (
    <div className="space-y-5">
      <section className="rounded-card bg-card p-5 shadow-card">
        <h2 className="font-display text-2xl">Reminder rules</h2>
        <form onSubmit={save} className="mt-4 grid gap-4 md:grid-cols-2">
          <label className="text-sm">
            Tell the lead after
            <span className="mt-1 flex items-center gap-2">
              <input
                type="number"
                min={1}
                max={14}
                value={days}
                disabled={locked}
                onChange={(event) => setDays(Number(event.target.value))}
                className="min-h-11 w-24 rounded-full border border-line bg-white px-3"
              />
              <span>days</span>
            </span>
          </label>
          <label className="text-sm">
            Remind people this many days ahead
            <span className="mt-1 flex items-center gap-2">
              <input
                type="number"
                min={0}
                max={14}
                value={leadDays}
                disabled={locked}
                onChange={(event) => setLeadDays(Number(event.target.value))}
                className="min-h-11 w-24 rounded-full border border-line bg-white px-3"
              />
              <span>days</span>
            </span>
          </label>
          <div className="md:col-span-2">
            <Button type="submit" disabled={busy || locked}>
              Save rules
            </Button>
          </div>
        </form>
        <div className="mt-6">
          <p className="text-sm font-medium">Sending</p>
          <div className="mt-2">
            <ModeToggle auto={reminderAutoSend} locked={locked} />
          </div>
        </div>
      </section>
      <section className="grid gap-3 md:grid-cols-2">
        <Connection title="Task tracker" body={trackerMode === "clickup" ? "ClickUp list is in use." : "Mock ClickUp list is in use."} ready={connections.clickup} />
        <Connection title="Slack" body={connections.slack ? "Live channel. Sends wait for approval." : "Mock channel. Nothing leaves this app."} ready={connections.slack} />
        <Connection title="Narrative" body={providerLabel} ready={connections.provider !== "fallback"} />
        <Connection title="Notion, Gmail, Sheets" body="Used when you publish the weekly report." ready={connections.notion || connections.gmail || connections.sheets} />
      </section>
      <section className="rounded-card bg-card p-5 shadow-card">
        <h2 className="font-display text-2xl">Task source</h2>
        <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
          {connections.clickup
            ? "A ClickUp token is set. Pulling replaces the demo promises with that list."
            : "No ClickUp token is set, so the Northline demo list stays in place."}
        </p>
        {trackerWarning ? <p className="mt-2 text-sm text-late">{trackerWarning}</p> : null}
        <div className="mt-4 flex flex-wrap gap-2">
          <Button onClick={pull} disabled={locked || busy || !connections.clickup}>
            Pull from ClickUp
          </Button>
          <Button variant="quiet" onClick={reset} disabled={locked || busy}>
            Return to sample data
          </Button>
        </div>
      </section>
      {note ? (
        <p role="status" className="text-sm text-muted">
          {note}
        </p>
      ) : null}
    </div>
  );
}

function Connection({ title, body, ready }: { title: string; body: string; ready: boolean }) {
  return (
    <article className="rounded-card bg-card p-4 shadow-card">
      <p className="text-xs uppercase tracking-[0.14em] text-muted">{ready ? "Connected" : "Demo"}</p>
      <h3 className="mt-1 font-display text-xl">{title}</h3>
      <p className="mt-1 text-sm leading-5 text-muted">{body}</p>
    </article>
  );
}
