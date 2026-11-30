"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/dialog";

export function ModeToggle({ auto, locked = false }: { auto: boolean; locked?: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  async function save(next: boolean) {
    if (locked) return;
    setBusy(true);
    await fetch("/api/settings", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ reminderAutoSend: next }),
    });
    setBusy(false);
    setOpen(false);
    router.refresh();
  }

  return (
    <div>
      <div className="inline-flex rounded-full bg-[#f3efe6] p-1" role="group" aria-label="How reminders leave the app">
        <button type="button" aria-pressed={!auto} disabled={busy || locked} onClick={() => save(false)} className={`press min-h-10 rounded-full px-4 text-sm disabled:opacity-60 ${auto ? "text-ink" : "bg-tide-900 text-[#f4efe6]"}`}>
          Approve
        </button>
        <button type="button" aria-pressed={auto} disabled={busy || locked} onClick={() => { if (!auto) setOpen(true); }} className={`press min-h-10 rounded-full px-4 text-sm disabled:opacity-60 ${auto ? "bg-tide-900 text-[#f4efe6]" : "text-ink"}`}>
          Auto
        </button>
      </div>
      <p className="mt-2 max-w-md text-sm leading-5 text-muted">
        {auto
          ? "Auto mode is on. New drafts are marked sent in the mock channel. A live Slack workspace still waits for your click."
          : "Approve mode is on. Reminders stay as drafts until you send them."}
      </p>
      <Modal
        open={open}
        onOpenChange={setOpen}
        title="Turn on auto mode?"
        description="New drafts will be marked sent in the mock Slack channel when you run the check. A live Slack workspace still waits for your approval. Drafts already waiting stay until you approve them."
      >
        <div className="flex justify-end gap-2">
          <Button variant="quiet" onClick={() => setOpen(false)}>
            Keep approve mode
          </Button>
          <Button onClick={() => save(true)} disabled={busy}>
            Turn on auto mode
          </Button>
        </div>
      </Modal>
    </div>
  );
}
