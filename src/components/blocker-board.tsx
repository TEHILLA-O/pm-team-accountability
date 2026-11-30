"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { SEVERITY_LABEL } from "@/lib/labels";
import type { BlockerSeverity } from "@/lib/types";
import { Button } from "@/components/ui/button";

type Card = {
  id: string;
  summary: string;
  waitingOn: string;
  severity: BlockerSeverity;
  age: number;
  column: "fresh" | "waiting" | "lead" | "resolved";
  personName: string;
  hue: string;
  projectName: string;
  title: string;
  resolved: boolean;
};

export function BlockerBoard({
  columns,
  cards,
  locked = false,
}: {
  columns: Array<{ id: Card["column"]; title: string; hint: string }>;
  cards: Card[];
  locked?: boolean;
}) {
  const router = useRouter();
  const [pending, setPending] = useState<string | null>(null);

  async function resolve(id: string) {
    if (locked) return;
    setPending(id);
    await fetch(`/api/blockers/${id}/resolve`, { method: "POST" });
    router.refresh();
    setPending(null);
  }

  return (
    <div className="grid gap-4 lg:grid-cols-4">
      {columns.map((column) => {
        const mine = cards.filter((card) => card.column === column.id);
        return (
          <section key={column.id} className="rounded-card bg-card/80 p-3 shadow-card" aria-label={column.title}>
            <header className="px-1 pb-3">
              <h2 className="font-display text-xl text-ink">{column.title}</h2>
              <p className="text-xs leading-5 text-muted">{column.hint}</p>
            </header>
            <ul className="space-y-3">
              {mine.length === 0 ? <li className="rounded-2xl bg-[#f6f1e8] px-3 py-4 text-sm text-muted">Nothing in this column.</li> : null}
              {mine.map((card) => (
                <li key={card.id} className="rounded-2xl border border-line bg-card p-3">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: card.hue }} aria-hidden />
                    <p className="text-sm font-medium">{card.personName}</p>
                  </div>
                  <p className="mt-2 text-sm leading-5 text-ink">{card.summary}</p>
                  <p className="mt-2 text-xs leading-5 text-muted">
                    {card.title} · {card.projectName}
                  </p>
                  <p className="mt-1 text-xs text-muted">Waiting on {card.waitingOn}</p>
                  <p className="mt-3 text-xs text-muted">
                    {SEVERITY_LABEL[card.severity]} · {card.age === 1 ? "1 day open" : `${card.age} days open`}
                  </p>
                  {!card.resolved ? (
                    <Button variant="quiet" className="mt-3 min-h-9 whitespace-nowrap px-3 text-xs" disabled={locked || pending === card.id} onClick={() => resolve(card.id)}>
                      {pending === card.id ? "Saving" : "Mark resolved"}
                    </Button>
                  ) : null}
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
