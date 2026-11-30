"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

type Result = {
  draftsCreated: number;
  escalationsCreated: number;
  autoSent: number;
  warning?: string | null;
};

export function RunCheck({ locked = false }: { locked?: boolean }) {
  const router = useRouter();
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function run() {
    if (locked) return;
    setBusy(true);
    setNote(null);
    try {
      const response = await fetch("/api/pipeline/run", { method: "POST" });
      const data = (await response.json()) as Result & { error?: string };
      if (!response.ok) {
        setNote("The check did not finish. Try again.");
      } else if (data.draftsCreated === 0) {
        setNote("No new notes. Anything already drafted is still waiting for you.");
      } else {
        const notes = data.draftsCreated === 1 ? "1 kind note is ready." : `${data.draftsCreated} kind notes are ready.`;
        const flags =
          data.escalationsCreated === 0
            ? ""
            : data.escalationsCreated === 1
              ? " 1 is a quiet flag for a lead."
              : ` ${data.escalationsCreated} are quiet flags for a lead.`;
        const sent = data.autoSent > 0 ? ` ${data.autoSent} marked sent in the mock channel.` : " Nothing was sent.";
        setNote(`${notes}${flags}${sent}${data.warning ? ` ${data.warning}` : ""}`);
      }
      router.refresh();
    } catch {
      setNote("The check did not finish. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <Button onClick={run} disabled={busy || locked}>
        {busy ? "Checking" : "Run the check"}
      </Button>
      {note ? (
        <p role="status" className="max-w-sm text-sm leading-5 text-muted">
          {note}
        </p>
      ) : null}
    </div>
  );
}
