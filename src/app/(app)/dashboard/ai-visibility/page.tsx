import Link from "next/link";
import { PageHead } from "@/components/dash-charts";
import { requireFirm } from "@/lib/firm";
import { searchProviders } from "@/lib/queries";

export const metadata = { title: "AI visibility" };

export default async function AiVisibility() {
  const { supabase, firm } = await requireFirm("/dashboard/ai-visibility");
  const { data: services } = await supabase.from("provider_services").select("focus_pct, categories(slug, name)").eq("provider_id", firm.id).order("focus_pct", { ascending: false });

  // The Vettd assistant answers from the same ranked search buyers use, so a firm's place in it is its place in the answer.
  const rows = await Promise.all((services ?? []).map(async (s) => {
    const cat = s.categories as unknown as { slug: string; name: string } | null;
    if (!cat) return null;
    const r = await searchProviders({ category: cat.slug, sort: "rank" });
    const pos = r.items.findIndex((p) => p.id === firm.id);
    return { name: cat.name, slug: cat.slug, focus: s.focus_pct, pos: pos >= 0 ? pos + 1 : null, total: r.total };
  }));
  const list = rows.filter((r): r is NonNullable<typeof r> => Boolean(r));

  return (
    <div>
      <PageHead title="AI visibility" intro="Where your firm shows up when buyers ask the Vettd assistant for a service. The assistant lists the top five firms from the ranked directory, so a top-five place means you're named in the answer." />
      {!firm.published && <p className="mb-6 rounded-lg bg-brand/10 p-4 text-sm">Your profile isn&apos;t published yet, so the assistant can&apos;t name you. These are the places you&apos;d hold today.</p>}
      <div className="overflow-x-auto rounded-xl border border-line">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead className="bg-card text-muted">
            <tr><th className="p-3 font-medium">Service</th><th className="p-3 font-medium">Your share</th><th className="p-3 font-medium">Your place</th><th className="p-3 font-medium">In assistant answers?</th></tr>
          </thead>
          <tbody className="divide-y divide-line">
            {list.map((r) => (
              <tr key={r.slug}>
                <td className="p-3"><Link href={`/directory/${r.slug}`} className="hover:text-brand">{r.name}</Link></td>
                <td className="p-3 tabular-nums">{r.focus}%</td>
                <td className="p-3 tabular-nums">{r.pos ? `#${r.pos} of ${r.total}` : r.focus < 10 ? "Under 10%, not listed" : "Not listed yet"}</td>
                <td className="p-3">{r.pos && r.pos <= 5 ? <span className="text-brand">Yes, named</span> : <span className="text-muted">Not yet</span>}</td>
              </tr>
            ))}
            {!list.length && <tr><td colSpan={4} className="p-4 text-muted">Add service lines to your profile first.</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="card mt-8 p-5">
        <h2 className="font-display text-xl">How to move up</h2>
        <ul className="mt-3 space-y-2 text-sm text-muted">
          <li>Your place comes only from your published reviews: rating, how many, and how recent. Paying for a sponsored slot never changes it.</li>
          <li>Ask clients from the last 24 months for reviews; recent reviews count for more.</li>
          <li>Keep each service you really offer at 10% or more so you&apos;re listed in it.</li>
        </ul>
        <Link href="/methodology" className="mt-3 inline-block text-sm text-brand underline underline-offset-4">How we rank</Link>
      </div>
    </div>
  );
}
