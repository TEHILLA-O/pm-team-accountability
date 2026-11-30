import { ReportActions } from "@/components/report-actions";
import { formatDayWithYear } from "@/lib/dates";
import { currentAccess } from "@/lib/session";
import { reportView } from "@/lib/view";

export const dynamic = "force-dynamic";

export default async function ReportPage() {
  const data = await reportView();
  const access = await currentAccess();
  const report = data.report;
  const provider =
    report.provider === "fallback" ? "Rule based" : report.provider === "gemini" ? "Gemini" : report.provider === "groq" ? "Groq" : "OpenAI";

  return (
    <article className="space-y-6">
      <header>
        <p className="text-xs uppercase tracking-[0.16em] text-tide-700">Weekly accountability</p>
        <h1 className="mt-1 max-w-3xl font-display text-4xl leading-[1.1] text-ink md:text-5xl">{report.headline}</h1>
        <p className="mt-3 text-sm text-muted">
          {formatDayWithYear(report.weekStart)} to {formatDayWithYear(report.weekEnd)} · {provider}
        </p>
      </header>
      <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          ["On time", `${Math.round(report.onTimeRate * 100)}%`],
          ["Kept", String(report.kept)],
          ["Past date", String(report.pastDate)],
          ["Open blockers", String(report.openBlockers)],
        ].map(([label, value]) => (
          <div key={label} className="rounded-card bg-card p-4 shadow-card">
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="mt-1 font-display text-4xl">{value}</dd>
          </div>
        ))}
      </dl>
      <ReportActions canRefresh={access.canOperate} canPublish={access.canAdmin} />
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-card bg-card p-5 shadow-card">
          <h2 className="font-display text-2xl">Worth a thank you</h2>
          <ul className="mt-3 space-y-2 text-sm leading-6">
            {report.celebrations.length === 0 ? <li className="text-muted">No newly kept promises in this window.</li> : null}
            {report.celebrations.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </section>
        <section className="rounded-card bg-card p-5 shadow-card">
          <h2 className="font-display text-2xl">Where to help</h2>
          <ul className="mt-3 space-y-3 text-sm leading-6">
            {report.needsSupport.length === 0 ? <li className="text-muted">Nothing is waiting on help right now.</li> : null}
            {report.needsSupport.map((item) => (
              <li key={item.commitmentId}>
                <p className="font-medium">
                  {item.personName} · {item.commitment}
                </p>
                <p className="text-muted">
                  {item.daysPast > 0 ? `${item.daysPast} days past. ` : "Still ahead, and blocked. "}
                  {item.suggestion}
                </p>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <section className="rounded-card bg-card p-5 shadow-card">
        <h2 className="font-display text-2xl">People</h2>
        <ul className="mt-3 grid gap-3 md:grid-cols-2">
          {report.people.map((person) => (
            <li key={person.personId} className="rounded-2xl bg-[#f6f1e8] p-3 text-sm leading-6">
              <p className="font-medium">{person.name}</p>
              <p className="text-muted">{person.note}</p>
            </li>
          ))}
        </ul>
      </section>
      <section className="rounded-card bg-card p-5 shadow-card">
        <h2 className="font-display text-2xl">Blockers still open</h2>
        <ul className="mt-3 space-y-2 text-sm leading-6">
          {report.blockers.length === 0 ? <li className="text-muted">No open blockers.</li> : null}
          {report.blockers.map((blocker) => (
            <li key={`${blocker.personName}-${blocker.summary}`}>
              {blocker.personName} on {blocker.projectName}: {blocker.summary} Waiting on {blocker.waitingOn}. Open {blocker.daysOpen === 1 ? "1 day" : `${blocker.daysOpen} days`}.
            </li>
          ))}
        </ul>
      </section>
      <section className="rounded-card bg-tide-900 p-5 text-[#e7f0ef] shadow-card">
        <h2 className="font-display text-2xl text-white">Next focus</h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-6">
          {report.nextWeekFocus.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ol>
      </section>
      {data.emails.length + data.notion.length + data.sheets.length > 0 ? (
        <section className="text-sm text-muted">
          <h2 className="font-display text-2xl text-ink">Published from here</h2>
          <ul className="mt-2 space-y-1">
            {data.emails.map((email) => (
              <li key={email.id}>Email draft to {email.to}{email.mocked ? " (demo)" : ""}</li>
            ))}
            {data.notion.map((page) => (
              <li key={page.id}>{page.mocked ? "Mock Notion page" : page.url}</li>
            ))}
            {data.sheets.map((row) => (
              <li key={row.id}>Sheet row for {row.values[0]}{row.mocked ? " (demo)" : ""}</li>
            ))}
          </ul>
        </section>
      ) : null}
    </article>
  );
}
