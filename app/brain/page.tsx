import type { Metadata } from "next";
import { getBrain, type BrainJob, type Item } from "@/lib/brain";
import Diagram from "./Diagram";
import Live from "./Live";
import StateMark from "./StateMark";

export const metadata: Metadata = {
  title: "Brain",
  description: "Soukromý přehled",
  alternates: { canonical: "/brain" },
  robots: { index: false, follow: false },
};

// private and always fresh — never prerender or cache
export const dynamic = "force-dynamic";

const formatter = new Intl.DateTimeFormat("cs-CZ", {
  timeZone: "Europe/Prague",
  weekday: "short",
  day: "numeric",
  month: "numeric",
  hour: "numeric",
  minute: "2-digit",
});
const time = (iso: string) => (iso ? formatter.format(new Date(iso)) : "zatím ne");

function Heading({ children }: { children: React.ReactNode }) {
  return <h2 className="mb-5 text-xl font-bold">{children}</h2>;
}

function Jobs({ jobs }: { jobs: BrainJob[] }) {
  return (
    <ul className="border-t border-[var(--color-faint)]!">
      {jobs.map((job, index) => (
        <li
          key={index}
          className="grid gap-x-8 gap-y-2 border-b border-[var(--color-faint)]! py-4 text-sm md:grid-cols-[1fr_15rem_15rem]"
        >
          <div className="min-w-0">
            <p className="font-bold break-words">{job.title}</p>
            {job.text && <p className="mt-1 max-w-prose text-[var(--color-dim)]">{job.text}</p>}
          </div>
          <div>
            <p>{job.when}</p>
            <p className="mt-1 text-[var(--color-dim)]">
              {[job.where, job.ai ? "s AI" : "bez AI"].filter(Boolean).join(", ")}
            </p>
          </div>
          <div>
            <p>
              <StateMark state={job.state} />
            </p>
            <p className="mt-1 text-[var(--color-dim)]">Naposledy: {time(job.last)}</p>
            {job.next && <p className="text-[var(--color-dim)]">Příště: {time(job.next)}</p>}
          </div>
        </li>
      ))}
    </ul>
  );
}

function Items({ items }: { items: Item[] }) {
  return (
    <dl className="grid gap-x-10 gap-y-5 text-sm md:grid-cols-2">
      {items.map((item, index) => (
        <div key={index}>
          <dt className="font-bold">{item.title}</dt>
          <dd className="mt-1 max-w-prose text-[var(--color-dim)]">{item.text}</dd>
        </div>
      ))}
    </dl>
  );
}

export default async function BrainPage() {
  const brain = await getBrain();

  return (
    // the body does not scroll (single-screen homepage), so this page does
    <main lang="cs" className="h-dvh overflow-y-auto">
      <div className="mx-auto flex max-w-6xl flex-col gap-14 px-5 py-10 md:px-8">
        <header className="flex flex-col items-start gap-3">
          <h1 className="font-pixel text-3xl">Brain</h1>
          {brain ? (
            <>
              <Live at={brain.at} now={Date.now()} />
              <Summary jobs={brain.jobs} />
            </>
          ) : (
            <p className="text-sm text-[var(--color-dim)]">Server zatím neposlal žádná data.</p>
          )}
        </header>

        {brain && (
          <>
            <section>
              <Heading>Jak to celé funguje</Heading>
              <Diagram layers={brain.layers} nodes={brain.nodes} edges={brain.edges} />
            </section>

            {brain.steps.length > 0 && (
              <section>
                <Heading>Co se stane, když napíšeš Prometheovi</Heading>
                <ol className="flex max-w-prose list-decimal flex-col gap-4 pl-6 text-sm">
                  {brain.steps.map((step, index) => (
                    <li key={index} className="pl-2">
                      <strong>{step.title}</strong>
                      <p className="mt-1 text-[var(--color-dim)]">{step.text}</p>
                    </li>
                  ))}
                </ol>
              </section>
            )}

            <section>
              <Heading>Co běží automaticky</Heading>
              <Jobs jobs={brain.jobs} />
            </section>

            {brain.skills.length > 0 && (
              <section>
                <Heading>Co Prometheus umí</Heading>
                <Items items={brain.skills} />
              </section>
            )}
            {brain.safeguards.length > 0 && (
              <section>
                <Heading>Co neudělá bez tebe</Heading>
                <Items items={brain.safeguards} />
              </section>
            )}
            {brain.machine.length > 0 && (
              <section>
                <Heading>Stroj</Heading>
                <Items items={brain.machine} />
              </section>
            )}
          </>
        )}
      </div>
    </main>
  );
}

function Summary({ jobs }: { jobs: BrainJob[] }) {
  const failed = jobs.filter((job) => job.state === "error");
  const unknown = jobs.filter((job) => job.state === "unknown").length;
  return (
    <p className="text-sm">
      {`Automatizací: ${jobs.length}. `}
      {failed.length > 0
        ? `Chybu hlásí: ${failed.map((job) => job.title).join(", ")}.`
        : "Žádná nehlásí chybu."}
      {unknown > 0 && ` Zatím neověřeno: ${unknown}.`}
    </p>
  );
}
