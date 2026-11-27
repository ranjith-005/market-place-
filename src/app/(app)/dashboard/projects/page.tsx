import Link from "next/link";
import { deleteItem, toggleProjectShown } from "@/app/actions-dashboard";
import { CopyButton } from "@/components/copy-button";
import { money } from "@/components/ui";
import { requireFirm } from "@/lib/firm";

export const metadata = { title: "Case studies" };

function Illustration() {
  return (
    <div className="relative mx-auto h-[250px] w-full max-w-[380px]" aria-hidden>
      <div className="absolute left-0 top-0 w-[300px] rounded-lg bg-white p-4 text-ink shadow-xl">
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-brand">✦ Review for your client</p>
        <p className="mt-2 text-lg text-cta">★★★★★ <span className="text-sm font-semibold text-ink">5.0</span></p>
        <p className="mt-1 text-sm font-semibold">&ldquo;On time and 20% under budget.&rdquo;</p>
        <div className="mt-3 space-y-1.5">{[90, 75, 82, 60].map((w) => <div key={w} className="h-1.5 rounded bg-surface" style={{ width: `${w}%` }} />)}</div>
        <span className="mt-3 inline-block rounded bg-cta px-2 py-1 text-[10px] font-medium text-white">Send for approval</span>
      </div>
      <div className="absolute bottom-0 right-0 w-[190px] rounded-lg bg-white p-2 text-ink shadow-xl">
        <div className="rounded bg-head p-2"><div className="h-1.5 w-3/4 rounded bg-progress" /><div className="mt-1.5 h-1.5 w-1/2 rounded bg-white/40" /></div>
        <div className="mt-2 grid grid-cols-3 gap-1">{[0, 1, 2].map((i) => <div key={i} className="h-8 rounded bg-surface" />)}</div>
        <p className="mt-2 text-[9px] font-semibold uppercase tracking-[0.14em] text-brand">✦ Portfolio item</p>
        <p className="text-[10px] font-medium">Clinic booking app</p>
      </div>
    </div>
  );
}

export default async function Projects() {
  const { supabase, firm } = await requireFirm("/dashboard/projects");
  const [{ data: items }, { data: statuses }] = await Promise.all([
    supabase.from("portfolio_items").select("id, title, client_name, budget, started_on, ended_on, summary, outcome, show_on_profile, created_at, categories(name)").eq("provider_id", firm.id).order("created_at", { ascending: false }),
    supabase.rpc("my_review_statuses"),
  ]);
  type RS = { id: string; status: string; portfolio_item_id: string | null; overall: number };
  const reviews = (statuses ?? []) as RS[];
  const byItem = new Map(reviews.filter((r) => r.portfolio_item_id).map((r) => [r.portfolio_item_id, r]));
  const published = reviews.filter((r) => r.status === "published").length;
  const pending = reviews.filter((r) => r.status === "pending").length;
  const shown = (items ?? []).filter((i) => i.show_on_profile).length;
  const verified = firm.verified_tier !== "none";

  return (
    <div className="space-y-8">
      {!verified && (
        <div className="flex flex-wrap items-center gap-5 rounded-xl border border-line bg-surface p-5">
          <div className="grid size-12 place-items-center rounded-lg bg-card text-ink" aria-hidden><svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg></div>
          <div className="min-w-0 flex-1">
            <p className="font-medium">Free plan: your clients write reviews from scratch.</p>
            <p className="text-sm text-muted">Verified firms save clients time: each review starts from the project facts you already added here.</p>
          </div>
          <Link href="/dashboard/billing" className="btn-primary">Get verified</Link>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="flex items-center gap-3 font-display text-4xl">Case studies <span className="rounded-full bg-muted px-3 py-0.5 text-lg text-white tabular-nums">{items?.length ?? 0}</span></h1>
        <CopyButton text={`/review/new?provider=${firm.slug}`} label="Share your review link" />
      </div>

      <section className="grid items-center gap-8 overflow-hidden rounded-2xl bg-head p-8 text-head-ink md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] md:p-12">
        <Illustration />
        <div>
          <h2 className="font-display text-3xl">Case studies and their reviews live here</h2>
          <p className="mt-3 text-head-ink/80">Add a client project once. It becomes a portfolio item on your profile and gives you a review link with the project already filled in.</p>
          <Link href="/dashboard/projects/new" className="btn-primary mt-6">+ Add a case study</Link>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { n: published, l: "Reviews published", icon: "☆", href: "/dashboard/reviews" },
          { n: shown, l: "Case studies published", icon: "▣", href: "/dashboard/projects" },
          { n: pending, l: "Reviews in our check", icon: "◷", href: "/dashboard/reviews" },
        ].map((s) => (
          <Link key={s.l} href={s.href} className="card flex items-center gap-4 p-5 transition-colors hover:border-brand/40">
            <span className="grid size-12 place-items-center rounded-lg bg-surface text-xl text-brand" aria-hidden>{s.icon}</span>
            <span><span className="block font-display text-3xl tabular-nums">{s.n}</span><span className="text-sm text-muted">{s.l}</span></span>
          </Link>
        ))}
      </div>

      <section>
        <h2 className="font-display text-2xl">Your projects</h2>
        <div className="mt-3 overflow-x-auto rounded-xl border border-line bg-card">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="text-muted"><tr>{["Project", "Service", "Dates", "Portfolio", "Review", ""].map((h) => <th key={h} className="border-b border-line p-3 font-medium">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-line">
              {(items ?? []).map((it) => {
                const r = byItem.get(it.id);
                const link = `/review/new?provider=${firm.slug}&project=${it.id}`;
                return (
                  <tr key={it.id} className="align-top">
                    <td className="p-3"><p className="font-medium">{it.title}</p><p className="text-muted">{[it.client_name, it.budget ? money(it.budget) : null].filter(Boolean).join(" · ")}</p></td>
                    <td className="p-3">{(it.categories as unknown as { name: string } | null)?.name ?? "–"}</td>
                    <td className="whitespace-nowrap p-3 tabular-nums">{it.started_on ? `${it.started_on} → ${it.ended_on ?? "ongoing"}` : "–"}</td>
                    <td className="p-3">
                      <form action={toggleProjectShown}>
                        <input type="hidden" name="id" value={it.id} /><input type="hidden" name="show" value={it.show_on_profile ? "0" : "1"} />
                        <button className={`chip ${it.show_on_profile ? "text-good" : ""}`}>{it.show_on_profile ? "✓ On profile" : "Hidden"}</button>
                      </form>
                    </td>
                    <td className="p-3">
                      {r ? <span className={`chip ${r.status === "published" ? "text-good" : ""}`}>{r.status === "published" ? `Published · ${Number(r.overall).toFixed(1)}` : r.status === "pending" ? "In our check" : "Not accepted"}</span>
                        : <CopyButton text={link} label="Request review" />}
                    </td>
                    <td className="p-3 text-right"><form action={deleteItem}><input type="hidden" name="kind" value="portfolio" /><input type="hidden" name="id" value={it.id} /><button className="text-muted hover:text-bad">Remove</button></form></td>
                  </tr>
                );
              })}
              {!items?.length && <tr><td colSpan={6} className="p-6 text-muted">No projects yet. Add your first one above.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
