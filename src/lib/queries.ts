import { createClient } from "@/lib/supabase/server";
import type { Category, Review } from "@/lib/types";

export type SearchItem = {
  id: string;
  slug: string;
  name: string;
  tagline: string | null;
  hq_city: string | null;
  hq_country: string | null;
  team_size: string | null;
  hourly_rate: string | null;
  min_project: number | null;
  verified_tier: "none" | "verified" | "premier";
  stats: { review_count: number; verified_count: number; avg_rating: number; rank_score: number };
  services: { name: string; slug: string; focus_pct: number }[] | null;
};

export type SearchParams = {
  q?: string;
  category?: string;
  rates?: string[];
  teams?: string[];
  max_min_project?: number;
  country?: string;
  min_rating?: number;
  verified_only?: boolean;
  sort?: string;
  page?: number;
};

export const PAGE_SIZE = 12;

export async function searchProviders(p: SearchParams) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("search_providers", {
    q: p.q || null,
    category: p.category || null,
    rates: p.rates?.length ? p.rates : null,
    teams: p.teams?.length ? p.teams : null,
    max_min_project: p.max_min_project ?? null,
    country: p.country || null,
    min_rating: p.min_rating ?? null,
    verified_only: p.verified_only ?? false,
    sort: p.sort || "rank",
    lim: PAGE_SIZE,
    page: p.page ?? 1,
  });
  if (error) throw new Error(error.message);
  return data as { total: number; items: SearchItem[] };
}

export async function getCategories() {
  const supabase = await createClient();
  const { data } = await supabase.from("categories").select("id, parent_id, slug, name").order("id");
  return (data ?? []) as Category[];
}

export async function getCountries() {
  const supabase = await createClient();
  const { data } = await supabase.from("provider_countries").select("country").order("country");
  return (data ?? []).map((r) => r.country as string);
}

export async function getProvider(slug: string) {
  const supabase = await createClient();
  const { data: provider } = await supabase
    .from("providers")
    .select("*, provider_services(focus_pct, categories(id, slug, name)), portfolio_items(*)")
    .eq("slug", slug)
    .maybeSingle();
  if (!provider) return null;
  const [{ data: stats }, { data: reviews }] = await Promise.all([
    supabase.from("provider_stats").select("*").eq("provider_id", provider.id).single(),
    supabase
      .from("reviews")
      .select("*")
      .eq("provider_id", provider.id)
      .eq("status", "published")
      .order("created_at", { ascending: false }),
  ]);
  return { provider, stats, reviews: (reviews ?? []) as Review[] };
}

// ---------------------------------------------------------------- Clutch-parity reads
export type Badge = { provider_id: string; certified: boolean; sponsored: boolean };

export async function getBadges(ids: string[]) {
  if (!ids.length) return new Map<string, Badge>();
  const supabase = await createClient();
  const { data } = await supabase.from("provider_badges").select("*").in("provider_id", ids);
  return new Map((data ?? []).map((b: Badge) => [b.provider_id, b]));
}

export async function getSponsors(category?: string) {
  const supabase = await createClient();
  const { data } = await supabase.rpc("active_sponsors", { category: category ?? null });
  const ids = (data ?? []).map((p: { id: string }) => p.id);
  if (!ids.length) return [] as SearchItem[];
  // reuse the search shape so sponsored cards look like ranked ones: walk the ranked pages until all are found
  const known = new Map<string, SearchItem>();
  for (let page = 1; page <= 10; page++) {
    const r = await searchProviders({ sort: "rank", page });
    r.items.forEach((i) => known.set(i.id, i));
    if (ids.every((id: string) => known.has(id)) || page * PAGE_SIZE >= r.total) break;
  }
  return ids.map((id: string) => known.get(id)).filter(Boolean) as SearchItem[];
}

export async function getShortlistIds() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return new Set<string>();
  const { data } = await supabase.from("shortlists").select("provider_id");
  return new Set((data ?? []).map((r) => r.provider_id as string));
}
