import Link from "next/link";
import { redirect } from "next/navigation";
import { ProviderCard } from "@/components/provider-card";
import { getBadges, searchProviders, type SearchItem } from "@/lib/queries";
import { getUser } from "@/lib/supabase/server";

export const metadata = { title: "Saved firms" };

export default async function Shortlist() {
  const { supabase, user } = await getUser();
  if (!user) redirect("/login?next=/shortlist");
  const { data } = await supabase.from("shortlists").select("provider_id").order("created_at", { ascending: false });
  const ids = (data ?? []).map((r) => r.provider_id as string);
  const found = new Map<string, SearchItem>();
  for (let page = 1; ids.some((id) => !found.has(id)) && page <= 10; page++) {
    const r = await searchProviders({ sort: "rank", page });
    r.items.forEach((i) => found.set(i.id, i));
    if (page * 12 >= r.total) break;
  }
  const items = ids.map((id) => found.get(id)).filter(Boolean) as SearchItem[];
  const badges = await getBadges(ids);
  return (
    <div>
      <h1 className="font-display text-3xl">Saved firms</h1>
      <p className="mt-1 text-muted">{items.length} saved.{" "}
        {items.length > 1 && <Link className="underline" href={`/compare?ids=${items.slice(0, 3).map((i) => i.id).join(",")}`}>Compare the first three</Link>}
      </p>
      <div className="mt-6 space-y-4">
        {items.length === 0 && <p className="card p-8 text-muted">Press Save on any firm to keep it here. <Link className="underline" href="/directory">Browse firms</Link></p>}
        {items.map((p) => <ProviderCard key={p.id} p={p} saved certified={badges.get(p.id)?.certified} />)}
      </div>
    </div>
  );
}
