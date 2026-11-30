"use client";

export function SignOut({ light = false }: { light?: boolean }) {
  async function out() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/";
  }
  return (
    <button type="button" onClick={out} className={light ? "press min-h-11 rounded-full px-3 text-sm text-[#d5e6e3]" : "press min-h-11 rounded-full bg-card px-3 text-sm text-ink"}>
      Sign out
    </button>
  );
}
