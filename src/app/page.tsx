import Link from "next/link";
import { Bell, CalendarClock, CheckCircle2, LifeBuoy, ListChecks, TriangleAlert } from "lucide-react";
import { CommitmentList } from "@/components/commitment-list";
import { OnTimeRing } from "@/components/on-time-ring";
import { RunCheck } from "@/components/run-check";
import { AGENCY } from "@/lib/labels";
import { headlineFor } from "@/lib/analysis/report";
import { currentAccess } from "@/lib/session";
import { teamView } from "@/lib/view";

export const dynamic = "force-dynamic";

export default async function TeamPage() {
  const data = await teamView();
  const access = await currentAccess();
  const stats = [
    { label: "Promises", value: data.metrics.promises, icon: ListChecks, tone: "#1f7a72" },
    { label: "On time", value: data.metrics.kept, icon: CheckCircle2, tone: "#1f6b48" },
    { label: "Due soon", value: data.metrics.dueSoon + data.metrics.dueToday, icon: CalendarClock, tone: "#8a5d0b" },
    { label: "Past date", value: data.metrics.pastDate, icon: TriangleAlert, tone: "#9d3b28" },
    { label: "Blockers", value: data.metrics.blockers, icon: LifeBuoy, tone: "#2c5578" },
    { label: "Drafts waiting", value: data.metrics.draftsWaiting, icon: Bell, tone: "#c96a2b" },
  ];
  const maxOpen = Math.max(1, ...data.load.map((item) => item.open));

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.16em] text-tide-700">{AGENCY.name}</p>
          <h1 className="mt-1 font-display text-4xl leading-[1.05] text-ink md:text-5xl">{AGENCY.product}</h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
            {AGENCY.lede} Leads hear about a date after {data.settings.escalationAfterDays} days. Today is {data.asOfLabel}.
          </p>
        </div>
        <RunCheck locked={!access.canOperate} />
      </header>

      <section className="stagger grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6" aria-label="Studio snapshot">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <article key={stat.label} className="rounded-card bg-card p-4 shadow-card">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm text-muted">{stat.label}</p>
                <span className="grid h-8 w-8 place-items-center rounded-full" style={{ background: `${stat.tone}18`, color: stat.tone }} aria-hidden>
                  <Icon size={16} />
                </span>
              </div>
              <p className="mt-3 font-display text-4xl leading-none text-ink">{stat.value}</p>
            </article>
          );
        })}
      </section>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.7fr)_minmax(260px,0.85fr)] lg:items-start">
        <CommitmentList rows={data.rows} locked={!access.canOperate} />
        <div className="space-y-4 lg:sticky lg:top-8">
          <section className="rounded-card bg-card p-5 shadow-card">
            <h2 className="font-display text-2xl">Kept on time</h2>
            <p className="text-sm text-muted">Dated promises only. Work still ahead is left out.</p>
            <div className="mt-4 flex items-center gap-4">
              <OnTimeRing percent={data.metrics.onTimePercent} />
              <ul className="space-y-2 text-sm">
                <li className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-good" aria-hidden />{data.metrics.kept} kept</li>
                <li className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-soon" aria-hidden />{data.metrics.keptLate} closed late</li>
                <li className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-late" aria-hidden />{data.metrics.pastDate} past date</li>
              </ul>
            </div>
          </section>
          <section className="rounded-card bg-card p-5 shadow-card">
            <h2 className="font-display text-2xl">Open load</h2>
            <ul className="mt-4 space-y-3">
              {data.load.map((person) => (
                <li key={person.personId}>
                  <div className="mb-1 flex items-baseline justify-between text-sm">
                    <Link href={`/people/${person.personId}`} className="font-medium text-ink">
                      {person.name}
                    </Link>
                    <span className="text-muted">
                      {person.open} open{person.pastDate ? ` · ${person.pastDate} past` : ""}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[#e7e1d6]">
                    <div className="bar-fill h-full w-full rounded-full" style={{ transform: `scaleX(${person.open / maxOpen})`, background: person.hue }} />
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>

      <section className="rounded-card bg-tide-900 p-5 text-[#e7f0ef] shadow-card">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-[#9ec3bf]">Accountability report</p>
            <h2 className="mt-1 font-display text-3xl text-white">{headlineFor(data.metrics.onTimeRate, data.metrics.pastDate)}</h2>
          </div>
          <Link href="/report" className="press inline-flex min-h-11 items-center justify-center rounded-full bg-white px-4 text-sm font-medium text-tide-900">
            Open the weekly report
          </Link>
        </div>
        <dl className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
          <div>
            <dt className="text-xs text-[#9ec3bf]">On time</dt>
            <dd className="font-display text-3xl text-white">{data.metrics.onTimePercent}%</dd>
          </div>
          <div>
            <dt className="text-xs text-[#9ec3bf]">Past date</dt>
            <dd className="font-display text-3xl text-white">{data.metrics.pastDate}</dd>
          </div>
          <div>
            <dt className="text-xs text-[#9ec3bf]">Open blockers</dt>
            <dd className="font-display text-3xl text-white">{data.metrics.blockers}</dd>
          </div>
          <div>
            <dt className="text-xs text-[#9ec3bf]">With a lead</dt>
            <dd className="font-display text-3xl text-white">{data.metrics.escalations}</dd>
          </div>
        </dl>
      </section>

      <section>
        <h2 className="font-display text-2xl">Projects</h2>
        <ul className="mt-3 flex gap-3 overflow-x-auto pb-2">
          {data.projects.map((project) => (
            <li key={project.id} className="min-w-[200px] rounded-card bg-card p-4 shadow-card">
              <p className="font-medium text-ink">{project.name}</p>
              <p className="mt-1 text-xs text-muted">{project.client}</p>
              <p className="mt-3 text-sm text-tide-700">{project.tone}</p>
              <p className="mt-1 text-xs text-muted">
                {project.open} open{project.pastDate ? ` · ${project.pastDate} past date` : ""}
                {project.blocked ? ` · ${project.blocked} blocked` : ""}
              </p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
