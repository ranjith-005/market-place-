import { deleteItem, savePortfolio } from "@/app/actions-dashboard";
import { PageHead } from "@/components/dash-charts";
import { money } from "@/components/ui";
import { requireFirm } from "@/lib/firm";

export const metadata = { title: "Portfolio" };

export default async function Portfolio() {
  const { supabase, firm } = await requireFirm("/dashboard/portfolio");
  const { data: items } = await supabase.from("portfolio_items").select("*").eq("provider_id", firm.id).order("created_at", { ascending: false });

  return (
    <div>
      <PageHead title="Portfolio" intro="Projects shown on your public profile. Buyers look for work like theirs, so name the client's industry and the result." />
      <form action={savePortfolio} className="card grid gap-4 p-5 sm:grid-cols-2">
        <div><label className="label" htmlFor="pf-t">Project title</label><input id="pf-t" name="title" required minLength={2} maxLength={140} className="input" /></div>
        <div><label className="label" htmlFor="pf-c">Client <span className="text-muted">(optional)</span></label><input id="pf-c" name="client_name" maxLength={120} className="input" /></div>
        <div className="sm:col-span-2"><label className="label" htmlFor="pf-s">What you did and the result</label><textarea id="pf-s" name="summary" rows={3} maxLength={1000} className="input" /></div>
        <div><label className="label" htmlFor="pf-b">Project budget in USD <span className="text-muted">(optional)</span></label><input id="pf-b" name="budget" type="number" min={0} className="input" /></div>
        <div className="flex items-end"><button className="btn-primary">Add project</button></div>
      </form>

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {(items ?? []).map((it) => (
          <article key={it.id} className="card flex flex-col p-5">
            <h2 className="font-display text-xl">{it.title}</h2>
            <p className="text-sm text-muted">{[it.client_name, it.budget ? money(it.budget) : null].filter(Boolean).join(" · ")}</p>
            {it.summary && <p className="mt-3 flex-1 text-sm">{it.summary}</p>}
            <form action={deleteItem} className="mt-4"><input type="hidden" name="kind" value="portfolio" /><input type="hidden" name="id" value={it.id} /><button className="text-sm text-muted hover:text-bad">Remove</button></form>
          </article>
        ))}
        {!items?.length && <p className="text-muted">No projects yet. Add your first one above.</p>}
      </div>
    </div>
  );
}
