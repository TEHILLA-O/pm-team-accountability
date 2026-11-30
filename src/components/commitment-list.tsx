"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Search } from "lucide-react";
import { StatusPill } from "@/components/status-pill";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/dialog";
import type { BlockerSeverity, DeadlineState } from "@/lib/types";

export type CommitmentItem = {
  id: string;
  title: string;
  personId: string;
  personName: string;
  hue: string;
  projectName: string;
  dueLabel: string;
  state: DeadlineState;
  stateLabel: string;
  blocked: boolean;
  blockerSummary?: string;
  done: boolean;
};

const filters = ["All", "Past date", "Due soon", "Blocked", "Kept"] as const;

export function CommitmentList({ rows, showPerson = true, locked = false }: { rows: CommitmentItem[]; showPerson?: boolean; locked?: boolean }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<(typeof filters)[number]>("All");
  const [pending, setPending] = useState<string | null>(null);
  const [blockerFor, setBlockerFor] = useState<CommitmentItem | null>(null);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return rows.filter((row) => {
      if (filter === "Past date" && row.state !== "overdue") return false;
      if (filter === "Due soon" && row.state !== "due_soon" && row.state !== "due_today") return false;
      if (filter === "Blocked" && !row.blocked) return false;
      if (filter === "Kept" && row.state !== "kept" && row.state !== "kept_late") return false;
      if (!needle) return true;
      return `${row.title} ${row.personName} ${row.projectName}`.toLowerCase().includes(needle);
    });
  }, [rows, query, filter]);

  async function toggle(row: CommitmentItem) {
    if (locked) return;
    setPending(row.id);
    await fetch(row.done ? `/api/commitments/${row.id}/reopen` : `/api/commitments/${row.id}/kept`, { method: "POST" });
    router.refresh();
    setPending(null);
  }

  return (
    <section className="rounded-card bg-card p-4 shadow-card md:p-5">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="font-display text-2xl text-ink">Promises</h2>
          <p className="text-sm text-muted">Check one when it is kept. Raise a blocker when someone is waiting.</p>
        </div>
        <label className="relative block md:w-64">
          <span className="sr-only">Search promises</span>
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search promises"
            className="min-h-11 w-full rounded-full border border-line bg-white/70 pl-9 pr-3 text-sm outline-none"
          />
        </label>
      </div>
      <div className="mt-4 flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Filter promises">
        {filters.map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={filter === item}
            onClick={() => setFilter(item)}
            className={`press min-h-10 shrink-0 rounded-full px-3 text-sm ${filter === item ? "bg-tide-900 text-[#f4efe6]" : "bg-[#f3efe6] text-ink"}`}
          >
            {item}
          </button>
        ))}
      </div>
      <ul className="mt-3 divide-y divide-line/80">
        {visible.length === 0 ? <li className="py-8 text-sm text-muted">Nothing matches that filter.</li> : null}
        {visible.map((row) => (
          <li key={row.id} className="flex gap-3 py-3">
            <button
              type="button"
              role="checkbox"
              aria-checked={row.done}
              aria-label={row.done ? `Reopen ${row.title}` : `Mark ${row.title} as kept`}
              disabled={locked || pending === row.id}
              onClick={() => toggle(row)}
              className="press mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-md border border-line bg-white text-good"
            >
              {row.done ? <Check size={14} aria-hidden /> : null}
            </button>
            <div className="min-w-0 flex-1">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <p className="font-medium text-ink">{row.title}</p>
                  <p className="text-sm text-muted">
                    {row.projectName}
                    {showPerson ? (
                      <>
                        {" · "}
                        <Link href={`/people/${row.personId}`} className="underline decoration-transparent underline-offset-2 hover:decoration-current">
                          {row.personName}
                        </Link>
                      </>
                    ) : null}
                  </p>
                  {row.blocked && row.blockerSummary ? <p className="mt-1 text-sm text-block">Waiting: {row.blockerSummary}</p> : null}
                </div>
                <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                  <p className="text-sm text-muted">{row.dueLabel}</p>
                  <StatusPill tone={row.state}>{row.stateLabel}</StatusPill>
                  {row.blocked ? <StatusPill tone="blocked">Blocked</StatusPill> : null}
                  {!row.done ? (
                    <button type="button" className="press min-h-10 rounded-full px-2 text-sm text-tide-700 disabled:opacity-60" disabled={locked} onClick={() => setBlockerFor(row)}>
                      Add blocker
                    </button>
                  ) : null}
                </div>
              </div>
            </div>
          </li>
        ))}
      </ul>
      {blockerFor ? (
        <BlockerDialog
          row={blockerFor}
          onClose={() => setBlockerFor(null)}
          onSaved={() => {
            setBlockerFor(null);
            router.refresh();
          }}
        />
      ) : null}
    </section>
  );
}

function BlockerDialog({ row, onClose, onSaved }: { row: CommitmentItem; onClose: () => void; onSaved: () => void }) {
  const [summary, setSummary] = useState("");
  const [waitingOn, setWaitingOn] = useState("");
  const [severity, setSeverity] = useState<BlockerSeverity>("medium");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const choices: Array<{ id: BlockerSeverity; label: string }> = [
    { id: "low", label: "Small" },
    { id: "medium", label: "Needs a hand" },
    { id: "high", label: "Stuck" },
  ];

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const response = await fetch("/api/blockers", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ commitmentId: row.id, summary, waitingOn, severity }),
    });
    const data = (await response.json()) as { error?: string };
    setBusy(false);
    if (!response.ok) {
      setError(data.error ?? "That blocker did not save.");
      return;
    }
    onSaved();
  }

  return (
    <Modal open onOpenChange={(open) => !open && onClose()} title="Raise a blocker" description={`What is ${row.personName.split(" ")[0]} waiting on for ${row.title}?`}>
      <form onSubmit={submit} className="space-y-4">
        <label className="block text-sm">
          What is in the way
          <textarea value={summary} onChange={(event) => setSummary(event.target.value)} required minLength={3} className="mt-1 min-h-24 w-full rounded-2xl border border-line bg-white px-3 py-2" />
        </label>
        <label className="block text-sm">
          Waiting on
          <input value={waitingOn} onChange={(event) => setWaitingOn(event.target.value)} required minLength={2} className="mt-1 min-h-11 w-full rounded-full border border-line bg-white px-3" />
        </label>
        <div className="flex flex-wrap gap-2" role="group" aria-label="How stuck">
          {choices.map((choice) => (
            <button key={choice.id} type="button" aria-pressed={severity === choice.id} onClick={() => setSeverity(choice.id)} className={`press min-h-10 rounded-full px-3 text-sm ${severity === choice.id ? "bg-tide-900 text-[#f4efe6]" : "bg-[#f3efe6]"}`}>
              {choice.label}
            </button>
          ))}
        </div>
        {error ? <p className="text-sm text-late">{error}</p> : null}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="quiet" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={busy}>
            {busy ? "Saving" : "Save blocker"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
