import Link from "next/link";
import { peopleView } from "@/lib/view";

export const dynamic = "force-dynamic";

export default async function PeoplePage() {
  const people = await peopleView();
  return (
    <div>
      <p className="text-xs uppercase tracking-[0.16em] text-tide-700">Per person</p>
      <h1 className="mt-1 font-display text-4xl text-ink md:text-5xl">People</h1>
      <p className="mt-2 max-w-xl text-sm leading-6 text-muted">Each card is a view of one person. The numbers are there so you can help, not so you can rank anyone.</p>
      <ul className="mt-6 grid gap-3 sm:grid-cols-2">
        {people.map((person) => (
          <li key={person.id}>
            <Link href={`/people/${person.id}`} className="lift block rounded-card bg-card p-5 shadow-card">
              <div className="flex items-center gap-3">
                <span className="grid h-11 w-11 place-items-center rounded-full text-sm font-semibold text-white" style={{ background: person.hue }} aria-hidden>
                  {person.firstName.slice(0, 1)}
                  {person.name.split(" ")[1]?.slice(0, 1)}
                </span>
                <div>
                  <p className="font-medium text-ink">{person.name}</p>
                  <p className="text-sm text-muted">{person.role}</p>
                </div>
              </div>
              <p className="mt-4 font-display text-4xl text-ink">{person.onTimePercent}%</p>
              <p className="text-sm text-muted">kept on time</p>
              <p className="mt-3 text-sm text-muted">
                {person.open} open · {person.pastDate} past date · {person.blocked} blocked
              </p>
              <p className="mt-1 text-xs text-muted">{person.leadId ? `Lead: ${person.leadName}` : "Leads the studio"}</p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
