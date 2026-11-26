import { notFound } from "next/navigation";
import { addSponsorship, endSponsorship } from "@/app/actions-parity";
import { getCategories } from "@/lib/queries";
import { getUser } from "@/lib/supabase/server";

export const metadata = { title: "Sponsorships" };

export default async function Sponsors() {
  const { supabase, profile } = await getUser();
  if (profile?.role !== "admin") notFound();
  const [{ data: rows }, { data: firms }, cats] = await Promise.all([
    supabase.from("sponsorships").select("*, providers(name), categories(name)").order("ends_on", { ascending: false }),
    supabase.from("providers").select("id, name").order("name"),
    getCategories(),
  ]);
  const today = new Date().toISOString().slice(0, 10);
  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl">Sponsorships</h1>
        <p className="mt-1 text-muted">Sponsored firms show in a labelled strip above the ranked list (three at most per page). They never change scores, ranks or the leaders matrix.</p>
      </div>
      <form action={addSponsorship} className="card grid gap-3 p-5 sm:grid-cols-5 sm:items-end">
        <div className="sm:col-span-2"><label className="label" htmlFor="s-firm">Firm</label>
          <select id="s-firm" name="provider_id" className="input">{(firms ?? []).map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</select></div>
        <div><label className="label" htmlFor="s-cat">Where</label>
          <select id="s-cat" name="category_id" className="input"><option value="">All directory pages</option>
            {cats.map((c) => <option key={c.id} value={c.id}>{c.parent_id ? "– " : ""}{c.name}</option>)}</select></div>
        <div><label className="label" htmlFor="s-days">Days</label><input id="s-days" name="days" type="number" min={1} max={365} defaultValue={30} className="input" /></div>
        <div><input type="hidden" name="tier" value="standard" /><button className="btn-primary w-full">Add</button></div>
      </form>
      <table className="w-full text-sm">
        <thead><tr className="border-b border-line text-left text-muted"><th className="py-2">Firm</th><th>Where</th><th>Runs</th><th>Status</th><th /></tr></thead>
        <tbody>
          {(rows ?? []).map((r) => (
            <tr key={r.id} className="border-b border-line">
              <td className="py-3">{r.providers?.name}</td>
              <td>{r.categories?.name ?? "All pages"}</td>
              <td>{r.starts_on} to {r.ends_on}</td>
              <td>{r.ends_on < today ? "Ended" : r.starts_on > today ? "Scheduled" : "Live"}</td>
              <td className="text-right"><form action={endSponsorship}><input type="hidden" name="id" value={r.id} /><button className="btn-ghost">Remove</button></form></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
