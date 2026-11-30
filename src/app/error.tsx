"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function Error({ error, reset }: { error: Error; reset: () => void }) {
  useEffect(() => {
    const message = error.message.slice(0, 300);
    void fetch("/api/client-error", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ message: message || "Page error", path: window.location.pathname }),
    }).catch(() => undefined);
  }, [error]);

  return (
    <div className="mx-auto max-w-lg rounded-card bg-card p-8 shadow-card">
      <p className="text-xs uppercase tracking-[0.16em] text-tide-700">Something went wrong</p>
      <h1 className="mt-2 font-display text-4xl text-ink">The page could not finish.</h1>
      <p className="mt-3 text-sm leading-6 text-muted">The team data is still safe. Try the page again.</p>
      <Button className="mt-6" onClick={() => reset()}>
        Try again
      </Button>
    </div>
  );
}
