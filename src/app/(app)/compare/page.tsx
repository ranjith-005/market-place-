import Link from "next/link";
import { Stars, TierBadge, money } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Compare firms" };

type Row = {
  id: string; slug: string; name: string; hourly_rate: string; team_size: string; min_project: number;
  hq_city: string; hq_country: string; founded: number; verified_tier: "none" | "verified" | "premier";
};

export default async function Compare({ searchParams }: PageProps<"/compare">) {
  const sp = await searchParams;
  const ids = [...new Set([sp.ids, sp.add].flat().filter(Boolean).join(",").split(","))]
    .filter((x) => /^[0-9a-f-]{36}$/.test(x))
    .slice(0, 3);
  const supabase = await createClient();
  const [{ data: all }, { data: rows }, { data: stats }] = await Promise.all([
    supabase.from("providers").select("id, name").eq("published", true).order("name"),
    ids.length
      ? supabase.from("providers").select("id, slug, name, hourly_rate, team_size, min_project, hq_city, hq_country, founded, verified_tier").in("id", ids)
      : Promise.resolve({ data: [] as Row[] }),
    ids.length ? supabase.from("provider_stats").select("*").in("provider_id", ids) : Promise.resolve({ data: [] }),
  ]);
  const firms = ids.map((id) => (rows as Row[] | null)?.find((r) => r.id === id)).filter(Boolean) as Row[];
  const st = (id: string) => (stats ?? []).find((s: { provider_id: string }) => s.provider_id === id);

  const fields: [string, (r: Row) => React.ReactNode][] = [
    ["Rating", (r) => <span className="flex items-center gap-2"><strong>{Number(st(r.id)?.avg_rating ?? 0).toFixed(1)}</strong><Stars value={Number(st(r.id)?.avg_rating ?? 0)} /></span>],
    ["Vettd score", (r) => `${st(r.id)?.rank_score ?? 0}/100`],
    ["Reviews", (r) => `${st(r.id)?.review_count ?? 0} (${st(r.id)?.verified_count ?? 0} verified)`],
    ["Verification", (r) => <TierBadge tier={r.verified_tier} />],
    ["Hourly rate", (r) => `$${r.hourly_rate}`],
    ["Min. project", (r) => money(r.min_project)],
    ["Team size", (r) => r.team_size],
    ["Location", (r) => `${r.hq_city}, ${r.hq_country}`],
    ["Founded", (r) => r.founded],
  ];

  return (
    <div>
      <h1 className="font-display text-3xl font-semibold">Compare firms</h1>
      <p className="mt-1 text-muted">Pick up to three.</p>
      <form className="mt-5 flex flex-wrap gap-2">
        <input type="hidden" name="ids" value={ids.join(",")} />
        <select name="add" className="input max-w-xs" aria-label="Add a firm" disabled={ids.length >= 3}>
          {(all ?? []).filter((a) => !ids.includes(a.id)).map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
        <button className="btn-primary" disabled={ids.length >= 3}>Add</button>
        {ids.length > 0 && <Link href="/compare" className="btn-ghost">Clear</Link>}
      </form>
      {firms.length > 0 && (
        <div className="card mt-6 overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead>
              <tr className="border-b border-line">
                <th className="p-4 text-left font-normal text-muted" />
                {firms.map((f) => (
                  <th key={f.id} className="p-4 text-left">
                    <Link href={`/provider/${f.slug}`} className="font-display text-lg hover:text-brand">{f.name}</Link>
                    <Link href={`/compare?ids=${ids.filter((x) => x !== f.id).join(",")}`} className="ml-2 text-xs font-normal text-muted">remove</Link>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {fields.map(([k, fn]) => (
                <tr key={k} className="border-b border-line last:border-0">
                  <td className="p-4 text-muted">{k}</td>
                  {firms.map((f) => <td key={f.id} className="p-4">{fn(f)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
