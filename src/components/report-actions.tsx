"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export function ReportActions({ canRefresh = false, canPublish = false }: { canRefresh?: boolean; canPublish?: boolean }) {
  const router = useRouter();
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  async function run(path: string, key: string, success: string) {
    setBusy(key);
    const response = await fetch(path, { method: "POST" });
    const data = (await response.json()) as { error?: string; mocked?: boolean; url?: string };
    setBusy(null);
    if (!response.ok) setNote(data.error ?? "That did not save.");
    else if (data.url) setNote(data.mocked ? "A mock Notion page is ready." : "Published to Notion.");
    else setNote(data.mocked ? `${success} Saved in the sample log.` : success);
    router.refresh();
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <Button disabled={!canRefresh || busy !== null} onClick={() => run("/api/report", "refresh", "Report refreshed.")}>
          {busy === "refresh" ? "Writing" : "Refresh the narrative"}
        </Button>
        <Button variant="quiet" disabled={!canPublish || busy !== null} onClick={() => run("/api/report/email", "email", "Email draft saved.")}>
          Save email draft
        </Button>
        <Button variant="quiet" disabled={!canPublish || busy !== null} onClick={() => run("/api/report/notion", "notion", "Published.")}>
          Publish to Notion
        </Button>
        <Button variant="quiet" disabled={!canPublish || busy !== null} onClick={() => run("/api/report/sheet", "sheet", "Row added.")}>
          Add a sheet row
        </Button>
      </div>
      {note ? (
        <p role="status" className="mt-3 text-sm text-muted">
          {note}
        </p>
      ) : null}
    </div>
  );
}
