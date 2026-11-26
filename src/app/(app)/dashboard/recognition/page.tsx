import { deleteItem, saveAward } from "@/app/actions-dashboard";
import { PageHead } from "@/components/dash-charts";
import { requireFirm } from "@/lib/firm";

export const metadata = { title: "Industry recognition" };

export default async function Recognition() {
  const { supabase, firm } = await requireFirm("/dashboard/recognition");
  const [{ data: awards }, { data: stats }, { data: badges }] = await Promise.all([
    supabase.from("provider_awards").select("*").eq("provider_id", firm.id).order("year", { ascending: false }),
    supabase.from("provider_stats").select("rank_score, review_count, avg_rating").eq("provider_id", firm.id).maybeSingle(),
    supabase.from("provider_badges").select("*").eq("provider_id", firm.id).maybeSingle(),
  ]);

  return (
    <div>
      <PageHead title="Industry recognition" intro="Awards, certifications and press mentions shown on your profile. Add only what you can link to; our team removes claims we can't confirm." />

      <h2 className="font-display text-2xl">Earned on Vettd</h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        {[
          { t: "Certified", on: Boolean(badges?.certified), how: "Five or more published reviews averaging 4.5 or higher." },
          { t: "Verified business", on: firm.verified_tier !== "none", how: "We checked your registration and phoned reviewers." },
          { t: "Top-ranked", on: Number(stats?.rank_score ?? 0) >= 60, how: "A Vettd score of 60 or more." },
        ].map((b) => (
          <div key={b.t} className={`card p-4 ${b.on ? "border-brand/40" : ""}`}>
            <p className={`font-medium ${b.on ? "text-brand" : ""}`}>{b.on ? "✓ " : ""}{b.t}</p>
            <p className="mt-1 text-sm text-muted">{b.on ? "Shown on your profile." : b.how}</p>
          </div>
        ))}
      </div>

      <h2 className="mt-10 font-display text-2xl">Awards and press</h2>
      <form action={saveAward} className="card mt-3 grid gap-4 p-5 sm:grid-cols-4 sm:items-end">
        <div className="sm:col-span-2"><label className="label" htmlFor="aw-t">Award or mention</label><input id="aw-t" name="title" required minLength={2} maxLength={140} className="input" /></div>
        <div><label className="label" htmlFor="aw-i">Given by</label><input id="aw-i" name="issuer" maxLength={120} className="input" /></div>
        <div><label className="label" htmlFor="aw-y">Year</label><input id="aw-y" name="year" type="number" min={1950} max={2100} className="input" /></div>
        <div className="sm:col-span-3"><label className="label" htmlFor="aw-u">Link to proof</label><input id="aw-u" name="url" type="url" placeholder="https://" className="input" /></div>
        <button className="btn-primary">Add</button>
      </form>
      <ul className="mt-4 space-y-2">
        {(awards ?? []).map((a) => (
          <li key={a.id} className="card flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
            <span><span className="font-medium">{a.title}</span> <span className="text-muted">{[a.issuer, a.year].filter(Boolean).join(", ")}</span>{a.url && <> · <a href={a.url} target="_blank" rel="noreferrer nofollow" className="text-brand underline">proof</a></>}</span>
            <form action={deleteItem}><input type="hidden" name="kind" value="award" /><input type="hidden" name="id" value={a.id} /><button className="text-muted hover:text-bad">Remove</button></form>
          </li>
        ))}
        {!awards?.length && <li className="text-muted">Nothing added yet.</li>}
      </ul>
    </div>
  );
}
