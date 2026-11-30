"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, LayoutDashboard, LifeBuoy, ScrollText, Settings, Users } from "lucide-react";
import { cn } from "@/lib/cn";
import type { Access } from "@/lib/access";
import { SignOut } from "@/components/sign-out";
import { TipProvider } from "@/components/ui/tooltip";

const links = [
  { href: "/", label: "Team", icon: LayoutDashboard },
  { href: "/people", label: "People", icon: Users },
  { href: "/blockers", label: "Blockers", icon: LifeBuoy },
  { href: "/reminders", label: "Reminders", icon: Bell },
  { href: "/report", label: "Report", icon: ScrollText },
];

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function Shell({ children, access }: { children: React.ReactNode; access: Access }) {
  const pathname = usePathname();
  const showBanner = Boolean(access.banner) && pathname !== "/login";
  return (
    <TipProvider>
      <a href="#content" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-card focus:px-3 focus:py-2">
        Skip to content
      </a>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col bg-tide-900 text-[#e7f0ef] md:flex">
        <div className="px-5 pb-2 pt-6">
          <p className="text-[11px] uppercase tracking-[0.16em] text-[#9ec3bf]">Northline Studio</p>
          <p className="mt-2 font-display text-[1.65rem] leading-[1.05] text-white">Team Accountability</p>
          <p className="mt-2 text-sm leading-5 text-[#c5ddd9]">Kind follow up.</p>
        </div>
        <nav className="mt-6 flex flex-1 flex-col gap-1 px-3" aria-label="Primary">
          {links.map((link) => {
            const Icon = link.icon;
            const active = isActive(pathname, link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "press flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm",
                  active ? "bg-white/10 text-white" : "text-[#d5e6e3]",
                )}
              >
                <Icon size={18} aria-hidden />
                {link.label}
              </Link>
            );
          })}
        </nav>
        <div className="m-3 space-y-2">
          <Link href="/settings" className={cn("press flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm", pathname === "/settings" ? "bg-white/10 text-white" : "text-[#d5e6e3]")}>
            <Settings size={18} aria-hidden />
            Settings
          </Link>
          <Account access={access} />
        </div>
      </aside>
      <div className="md:pl-60">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-line/80 bg-[#efeae1]/90 px-4 py-3 backdrop-blur md:hidden">
          <div>
            <p className="text-[11px] uppercase tracking-[0.14em] text-tide-700">Northline</p>
            <p className="font-display text-xl leading-none">Accountability</p>
          </div>
          <div className="flex items-center gap-2">
            <Account access={access} compact />
            <Link href="/settings" className="press grid h-11 w-11 place-items-center rounded-full bg-card" aria-label="Settings">
              <Settings size={18} />
            </Link>
          </div>
        </header>
        <main id="content" className="page-enter mx-auto max-w-6xl px-4 pb-28 pt-5 md:px-8 md:pb-16 md:pt-8">
          {showBanner ? (
            <p id="access-banner" role="status" className="mb-4 rounded-2xl bg-[#f8efe3] px-4 py-3 text-sm leading-6 text-ink">
              {access.banner}{" "}
              {access.authEnabled && !access.role ? (
                <Link href="/login" className="font-medium text-tide-700 underline underline-offset-2">
                  Sign in
                </Link>
              ) : null}
            </p>
          ) : null}
          {children}
        </main>
        <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-[#fffcf7]/95 px-2 pb-[max(0.4rem,env(safe-area-inset-bottom))] pt-1 backdrop-blur md:hidden" aria-label="Primary">
          <ul className="grid grid-cols-5">
            {links.map((link) => {
              const Icon = link.icon;
              const active = isActive(pathname, link.href);
              return (
                <li key={link.href}>
                  <Link href={link.href} aria-current={active ? "page" : undefined} className={cn("flex min-h-14 flex-col items-center justify-center gap-1 text-[11px]", active ? "text-tide-700" : "text-muted")}>
                    <Icon size={18} aria-hidden />
                    {link.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </TipProvider>
  );
}

function Account({ access, compact = false }: { access: Access; compact?: boolean }) {
  if (!access.authEnabled) return null;
  if (!access.role) {
    return (
      <Link href="/login" className={cn("press inline-flex min-h-11 items-center justify-center rounded-full px-3 text-sm", compact ? "bg-card text-ink" : "text-[#d5e6e3]")}>
        Sign in
      </Link>
    );
  }
  return (
    <div className={cn("flex items-center gap-2", compact ? "" : "px-3")}>
      <span className={cn("text-xs uppercase tracking-[0.12em]", compact ? "text-tide-700" : "text-[#9ec3bf]")}>{access.role === "admin" ? "Admin" : "Lead"}</span>
      <SignOut light={!compact} />
    </div>
  );
}
