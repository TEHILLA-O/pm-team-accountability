import { BlockerBoard } from "@/components/blocker-board";
import { blockerBoard } from "@/lib/view";

export const dynamic = "force-dynamic";

export default function BlockersPage() {
  const board = blockerBoard();
  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs uppercase tracking-[0.16em] text-tide-700">Unresolved blockers</p>
        <h1 className="mt-1 font-display text-4xl text-ink md:text-5xl">Blocker board</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
          A blocker is a request for help. After {board.threshold} days it moves to the lead column so someone with more leverage can step in.
        </p>
      </div>
      <BlockerBoard columns={board.columns} cards={board.cards} />
    </div>
  );
}
