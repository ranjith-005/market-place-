import { ProfileEditor, type ProfileData } from "@/components/profile-editor";
import type { Section } from "@/app/actions-profile";
import { requireFirm } from "@/lib/firm";
import { getCategories } from "@/lib/queries";

export const metadata = { title: "Edit profile" };

const KEYS: Section[] = ["company", "team", "clients_ideal", "locations", "social", "tracking", "services", "industries", "clients", "diversity"];
const s = (v: unknown) => (v == null ? "" : String(v));

export default async function EditProfile({ searchParams }: PageProps<"/dashboard/profile">) {
  const { supabase, firm, profile, user } = await requireFirm("/dashboard/profile");
  const { section } = await searchParams;
  const [{ data: services }, { data: locs }, categories] = await Promise.all([
    supabase.from("provider_services").select("category_id, focus_pct").eq("provider_id", firm.id),
    supabase.from("provider_locations").select("*").eq("provider_id", firm.id).order("position"),
    getCategories(),
  ]);
  const sum = (a: { pct?: number; focus_pct?: number }[]) => a.reduce((t, x) => t + (x.pct ?? x.focus_pct ?? 0), 0);
  const arr = <T,>(v: unknown) => (Array.isArray(v) ? v : []) as T[];
  const industries = arr<{ name: string; pct: number }>(firm.industries);
  const clientSplit = arr<{ name: string; pct: number }>(firm.client_split);
  const customUrls = arr<{ label: string; url: string }>(firm.custom_urls);

  const done: Record<Section, boolean> = {
    company: Boolean(firm.name && firm.website && firm.sales_email && firm.founded && firm.team_size && firm.tagline && (firm.description?.length ?? 0) >= 50),
    team: Boolean(firm.story),
    clients_ideal: firm.min_project != null && Boolean(firm.hourly_rate) && (firm.ideal_budgets?.length ?? 0) > 0,
    locations: (locs?.length ?? 0) > 0,
    social: Boolean(firm.linkedin_url || firm.facebook_url || firm.x_url),
    tracking: Boolean(firm.ga_id || customUrls.length),
    services: sum(services ?? []) === 100,
    industries: industries.length > 0 && sum(industries) === 100,
    clients: clientSplit.length > 0 && sum(clientSplit) === 100,
    diversity: (firm.diversity?.length ?? 0) > 0 || firm.diversity_na,
  };

  const initial: ProfileData = {
    slug: firm.slug, published: firm.published,
    name: s(firm.name), website: s(firm.website), sales_email: s(firm.sales_email), scheduling_link: s(firm.scheduling_link), phone: s(firm.phone),
    founded: s(firm.founded), team_size: s(firm.team_size), tagline: s(firm.tagline), video_url: s(firm.video_url), languages: firm.languages ?? [],
    description: s(firm.description), story: s(firm.story),
    min_project: s(firm.min_project), hourly_rate: s(firm.hourly_rate), ideal_budgets: firm.ideal_budgets ?? [], ideal_sizes: firm.ideal_sizes ?? [],
    ideal_employees: firm.ideal_employees ?? [], ideal_locations: s(firm.ideal_locations), ideal_industries: s(firm.ideal_industries), ideal_notes: s(firm.ideal_notes),
    timezone: s(firm.timezone),
    locations: (locs?.length ? locs : firm.hq_city ? [{ country: firm.hq_country, city: firm.hq_city }] : [{ country: "", city: "" }])
      .map((l: Record<string, unknown>) => ({ country: s(l.country), city: s(l.city), street: s(l.street), phone: s(l.phone), employees: s(l.employees) })),
    linkedin_url: s(firm.linkedin_url), facebook_url: s(firm.facebook_url), x_url: s(firm.x_url), ga_id: s(firm.ga_id), custom_urls: customUrls,
    services: (services ?? []).map((x) => ({ category_id: x.category_id, pct: x.focus_pct })),
    industries, client_split: clientSplit, diversity: firm.diversity ?? [], diversity_na: Boolean(firm.diversity_na),
  };
  const start = KEYS.includes(section as Section) ? (section as Section) : "company";

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-5">
        <h1 className="font-display text-3xl">Welcome, {profile?.full_name ?? user.email}</h1>
        <div className="flex items-center gap-3 text-sm">
          <span className="rounded-md bg-surface px-3 py-1 font-medium text-brand">{firm.verified_tier !== "none" ? "Verified profile" : "Free profile"}</span>
          <span className="text-muted">Need help? <a href="mailto:support@vettd.example" className="text-brand underline">Contact us</a></span>
        </div>
      </div>
      <ProfileEditor initial={initial} categories={categories} done={done} start={start} />
    </div>
  );
}
