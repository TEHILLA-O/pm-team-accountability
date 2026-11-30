"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ModeToggle } from "@/components/mode-toggle";

type Draft = {
  id: string;
  kind: "nudge" | "escalation";
  body: string;
  reason: string;
  status: "draft" | "sent" | "dismissed";
  channel: string;
  ownerName: string;
  toName: string;
  title: string;
  projectName: string;
};

export function ReminderDesk({
  auto,
  slackLive,
  drafts,
  sent,
  locked = false,
  modeLocked = false,
}: {
  auto: boolean;
  slackLive: boolean;
  drafts: Draft[];
  sent: Array<{ id: string; toName: string; body: string; channel: string; mocked: boolean }>;
  locked?: boolean;
  modeLocked?: boolean;
}) {
  const router = useRouter();
  const [pending, setPending] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const waiting = drafts.filter((draft) => draft.status === "draft");
  const settled = drafts.filter((draft) => draft.status !== "draft");

  async function act(id: string, action: "approve" | "dismiss") {
    if (locked) return;
    setPending(id);
    const response = await fetch(`/api/reminders/${id}/${action}`, { method: "POST" });
    const data = (await response.json()) as { error?: string; mocked?: boolean };
    setPending(null);
    if (!response.ok) setNote(data.error ?? "That note did not send.");
    else if (action === "approve") setNote(data.mocked ? "Sent to the mock Slack channel." : "Sent to the live Slack channel.");
    else setNote("Draft dismissed. You can run the check again later.");
    router.refresh();
  }

  async function approveAll() {
    if (locked) return;
    setPending("all");
    const response = await fetch("/api/reminders/approve-all", { method: "POST" });
    const data = (await response.json()) as { sent: number; failed: number };
    setPending(null);
    const sentLine = data.sent === 1 ? "1 note sent." : `${data.sent} notes sent.`;
    setNote(data.failed ? `${data.sent} sent. ${data.failed} still waiting.` : sentLine);
    router.refresh();
  }

  return (
    <div className="space-y-5">
      <section className="rounded-card bg-card p-5 shadow-card">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div>
            <h2 className="font-display text-2xl">Delivery</h2>
            <p className="mt-1 text-sm text-muted">{slackLive ? "A live Slack channel is connected. Every send still needs a click." : "Slack is mocked. Approved notes appear in the channel below."}</p>
          </div>
          <ModeToggle auto={auto} locked={modeLocked} />
        </div>
      </section>
      {note ? (
        <p role="status" className="text-sm text-muted">
          {note}
        </p>
      ) : null}
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-2xl">Waiting for you</h2>
        <Button variant="quiet" disabled={locked || waiting.length === 0 || pending === "all"} onClick={approveAll}>
          Approve all waiting
        </Button>
      </div>
      <ul className="space-y-3">
        {waiting.length === 0 ? <li className="rounded-card bg-card p-6 text-sm text-muted shadow-card">No drafts yet. Run the check and kind notes will wait here.</li> : null}
        {waiting.map((draft) => (
          <li key={draft.id} className="rounded-card bg-card p-5 shadow-card">
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
              <span className="rounded-full bg-[#f3efe6] px-2 py-1 text-ink">{draft.kind === "escalation" ? "For a lead" : "For the owner"}</span>
              <span>{draft.reason}</span>
              <span>· {draft.channel}</span>
            </div>
            <p className="mt-2 text-sm font-medium">
              {draft.title} · {draft.projectName}
            </p>
            <p className="text-xs text-muted">
              To {draft.toName}
              {draft.toName !== draft.ownerName ? `, about ${draft.ownerName}` : ""}
            </p>
            <p className="mt-3 text-sm leading-6 text-ink">{draft.body}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button disabled={locked || pending === draft.id} onClick={() => act(draft.id, "approve")}>
                Approve and send
              </Button>
              <Button variant="quiet" disabled={locked || pending === draft.id} onClick={() => act(draft.id, "dismiss")}>
                Dismiss
              </Button>
            </div>
          </li>
        ))}
      </ul>
      {settled.length > 0 ? (
        <section>
          <h2 className="font-display text-2xl">Already handled</h2>
          <ul className="mt-3 space-y-2">
            {settled.slice(0, 8).map((draft) => (
              <li key={draft.id} className="rounded-2xl bg-card px-4 py-3 text-sm text-muted shadow-card">
                <span className="text-ink">{draft.toName}</span> · {draft.status === "sent" ? "Sent" : "Dismissed"} · {draft.title}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {sent.length > 0 ? (
        <section className="rounded-card bg-tide-900 p-5 text-[#e7f0ef] shadow-card">
          <h2 className="font-display text-2xl text-white">Recent sends</h2>
          <ul className="mt-3 space-y-3">
            {sent.map((message) => (
              <li key={message.id} className="text-sm leading-6">
                <p className="text-xs uppercase tracking-[0.12em] text-[#9ec3bf]">
                  {message.channel} · {message.toName} · {message.mocked ? "Mock" : "Live"}
                </p>
                <p className="mt-1">{message.body}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
