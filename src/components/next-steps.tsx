import Link from "next/link";

export type Step = { label: string; href: string; done: boolean };

// A short "where am I, what's next" strip for the dashboards. The first unfinished step is the call to action.
export function NextSteps({ title, steps }: { title: string; steps: Step[] }) {
  const next = steps.findIndex((s) => !s.done);
  return (
    <section aria-label={title} className="card p-5 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-xl">{title}</h2>
        <p className="text-sm text-muted tabular-nums">{steps.filter((s) => s.done).length} of {steps.length} done</p>
      </div>
      <ol className="mt-4 grid gap-2 sm:grid-cols-[repeat(auto-fit,minmax(9rem,1fr))]">
        {steps.map((s, i) => {
          const isNext = i === next;
          return (
            <li key={s.label}>
              <Link href={s.href} aria-current={isNext ? "step" : undefined}
                className={`flex h-full min-h-14 items-center gap-3 rounded-lg border p-3 text-sm transition-colors ${isNext ? "border-brand bg-brand/10 font-semibold text-ink" : s.done ? "border-line text-muted" : "border-line text-ink hover:bg-surface"}`}>
                <span aria-hidden className={`grid size-7 shrink-0 place-items-center rounded-full text-xs font-semibold tabular-nums ${s.done ? "bg-progress text-white" : isNext ? "bg-brand text-brand-ink" : "bg-surface text-muted"}`}>
                  {s.done ? "✓" : i + 1}
                </span>
                <span>{s.label}{s.done && <span className="sr-only"> (done)</span>}{isNext && <span className="sr-only"> (next step)</span>}</span>
              </Link>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
