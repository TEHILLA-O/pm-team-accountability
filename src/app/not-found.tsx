import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg rounded-card bg-card p-8 shadow-card">
      <p className="text-xs uppercase tracking-[0.16em] text-tide-700">Missing page</p>
      <h1 className="mt-2 font-display text-4xl text-ink">That page is not here.</h1>
      <p className="mt-3 text-sm leading-6 text-muted">The person or note you asked for is not in this studio workspace.</p>
      <Button asChild className="mt-6">
        <Link href="/">Back to the team</Link>
      </Button>
    </div>
  );
}
