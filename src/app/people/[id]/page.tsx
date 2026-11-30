import Link from "next/link";
import { notFound } from "next/navigation";
import { CommitmentList } from "@/components/commitment-list";
import { SEVERITY_LABEL } from "@/lib/labels";
import { currentAccess } from "@/lib/session";
import { personView } from "@/lib/view";

export const dynamic = "force-dynamic";

export default async function PersonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const view = await personView(id);
  const access = await currentAccess();
  if (!view) notFound();
  const { person } = view;
  const line =
    view.pastDate === 0 && view.blocked === 0
      ? `${person.firstName} is in a good place. Nothing here needs a chase.`
      : view.blocked > 0
        ? `${person.firstName} is waiting on help. Clearing the path will do more than another reminder.`
        : `${person.firstName} has dates that passed. A smaller slice or a new date is a fair next step.`;

  return (
    <div className="space-y-6">
      <div>
        <Link href="/people" className="text-sm text-tide-700">
          All people
        </Link>
        <div className="mt-3 flex items-center gap-4">
          <span className="grid h-14 w-14 place-items-center rounded-full text-lg font-semibold text-white" style={{ background: person.hue }} aria-hidden>
            {person.firstName.slice(0, 1)}
            {person.name.split(" ")[1]?.slice(0, 1)}
          </span>
          <div>
            <h1 className="font-display text-4xl text-ink md:text-5xl">{person.name}</h1>
            <p className="text-sm text-muted">
              {person.role}
              {view.leadName ? ` · Lead ${view.leadName}` : " · Delivery lead"}
            </p>
          </div>
        </div>
        <p className="mt-4 max-w-2xl text-sm leading-6 text-ink">{line}</p>
      </div>
      <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          ["On time", `${view.onTimePercent}%`],
          ["Kept", String(view.kept)],
          ["Past date", String(view.pastDate)],
          ["Blocked", String(view.blocked)],
        ].map(([label, value]) => (
          <div key={label} className="rounded-card bg-card p-4 shadow-card">
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="mt-1 font-display text-3xl">{value}</dd>
          </div>
        ))}
      </dl>
      {view.reports.length > 0 ? (
        <p className="text-sm text-muted">
          People who look to {person.firstName}: {view.reports.map((item) => item.name).join(", ")}
        </p>
      ) : null}
      <CommitmentList rows={view.rows} showPerson={false} locked={!access.canOperate} />
      <section className="rounded-card bg-card p-5 shadow-card">
        <h2 className="font-display text-2xl">Blockers</h2>
        <ul className="mt-3 space-y-3">
          {view.blockers.length === 0 ? <li className="text-sm text-muted">No blockers on this person.</li> : null}
          {view.blockers.map((blocker) => (
            <li key={blocker.id} className="rounded-2xl bg-[#f6f1e8] p-3 text-sm">
              <p className="font-medium">{blocker.summary}</p>
              <p className="mt-1 text-muted">
                {blocker.title} · Waiting on {blocker.waitingOn} · {SEVERITY_LABEL[blocker.severity]} · {blocker.open ? "Open" : "Resolved"}
              </p>
            </li>
          ))}
        </ul>
      </section>
      <section className="rounded-card bg-card p-5 shadow-card">
        <h2 className="font-display text-2xl">Notes about {person.firstName}</h2>
        <ul className="mt-3 space-y-3">
          {view.notes.length === 0 ? <li className="text-sm text-muted">No reminders yet. Run the check from the team view.</li> : null}
          {view.notes.map((note) => (
            <li key={note.id} className="text-sm leading-6">
              <p className="text-xs uppercase tracking-[0.12em] text-muted">
                {note.kind === "escalation" ? "For a lead" : "For the owner"} · {note.status === "sent" ? "Sent" : note.status === "dismissed" ? "Dismissed" : "Waiting"}
              </p>
              <p className="mt-1">{note.body}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
