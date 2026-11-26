import Link from "next/link";
import { QuoteHero } from "@/components/quote-hero";
import { getUser } from "@/lib/supabase/server";

export const metadata = { title: "Get a quote" };

export default async function GetAQuote() {
  const { supabase } = await getUser();
  const [{ count: firms }, { count: reviews }] = await Promise.all([
    supabase.from("providers").select("id", { count: "exact", head: true }).eq("published", true),
    supabase.from("reviews").select("id", { count: "exact", head: true }).eq("status", "published"),
  ]);

  return (
    <div className="space-y-12">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-surface p-5">
        <div className="flex items-center gap-4">
          <span className="grid size-12 place-items-center rounded-lg bg-card text-brand" aria-hidden>
            <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" /></svg>
          </span>
          <div>
            <p className="font-display text-xl">Every review is read by a person before it counts</p>
            <p className="text-sm text-muted">{reviews ?? 0} checked reviews across {firms ?? 0} firms. Paying never changes a firm&apos;s score.</p>
          </div>
        </div>
        <Link href="/methodology" className="btn-ghost">How we rank</Link>
      </div>

      <section className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div>
          <h1 className="font-display text-5xl leading-[1.05] sm:text-6xl">Connect with trusted firms for your next project.</h1>
          <div className="mt-10"><QuoteHero /></div>
        </div>
        <div className="relative hidden h-[360px] lg:block" aria-hidden>
          <div className="absolute inset-x-8 top-10 space-y-3">
            {[["Bright Logic", "4.8", "Web development · $10k+"], ["Atlas Digital", "4.6", "Business services · $10k+"], ["Iron Labs", "4.0", "Mobile apps · $10k+"]].map(([n, r, s], i) => (
              <div key={n} className="card flex items-center gap-4 p-4 shadow-lg" style={{ transform: `translateX(${i * 24}px)` }}>
                <span className="grid size-10 place-items-center rounded-full bg-surface font-semibold text-brand">{n[0]}</span>
                <span className="flex-1"><span className="block font-medium">{n}</span><span className="text-sm text-muted">{s}</span></span>
                <span className="text-sm font-semibold"><span className="text-cta">★</span> {r}</span>
              </div>
            ))}
            <div className="ml-auto w-fit rounded-full bg-head px-4 py-2 text-sm text-head-ink shadow-lg">3 firms match your brief</div>
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {[
          ["Tell us what you need", "A few lines are enough: the work, your budget and when you want to start."],
          ["We shortlist firms that fit", "Matched on service, budget and reviews. You choose who sees your project."],
          ["Compare replies, then decide", "Firms reply in your dashboard. Message them, compare, and pick one."],
        ].map(([t, d], i) => (
          <div key={t} className="card p-6">
            <p className="font-display text-3xl text-brand tabular-nums">{i + 1}</p>
            <h2 className="mt-2 font-display text-xl">{t}</h2>
            <p className="mt-1 text-sm text-muted">{d}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
