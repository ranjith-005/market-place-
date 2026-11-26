import { redirect } from "next/navigation";
import { ListingWizard } from "@/components/listing-wizard";
import { getCategories } from "@/lib/queries";
import { getUser } from "@/lib/supabase/server";

export const metadata = { title: "List your firm" };

export default async function ListYourFirm({ searchParams }: PageProps<"/list-your-firm">) {
  const { supabase, user, profile } = await getUser();
  if (!user) redirect("/login?next=/list-your-firm");
  const { step } = await searchParams;

  const [{ data: firm }, categories] = await Promise.all([
    supabase.from("providers").select("*, provider_services(category_id, focus_pct), provider_locations(*)").eq("owner_id", user.id).maybeSingle(),
    getCategories(),
  ]);

  const locations = (firm?.provider_locations ?? [])
    .sort((a: { position: number }, b: { position: number }) => a.position - b.position)
    .map((l: { country: string; city: string; street: string | null; phone: string | null; employees: string | null }) => ({
      country: l.country, city: l.city, street: l.street ?? "", phone: l.phone ?? "", employees: l.employees ?? "",
    }));
  if (!locations.length && firm?.hq_city) locations.push({ country: firm.hq_country ?? "", city: firm.hq_city, street: "", phone: "", employees: "" });

  const asked = Number(step);
  const start = asked >= 1 && asked <= 5 ? asked : firm ? Math.min(firm.onboarding_step ?? 1, 5) : 1;

  return (
    <ListingWizard
      startStep={start}
      editing={Boolean(firm?.submitted_at || firm?.published)}
      categories={categories}
      initial={{
        full_name: profile?.full_name ?? "",
        job_title: "",
        name: firm?.name ?? profile?.company ?? "",
        website: firm?.website ?? "",
        sales_email: firm?.sales_email ?? user.email ?? "",
        scheduling_link: firm?.scheduling_link ?? "",
        phone: firm?.phone ?? "",
        founded: firm?.founded ? String(firm.founded) : "",
        team_size: firm?.team_size ?? "",
        tagline: firm?.tagline ?? "",
        description: firm?.description ?? "",
        min_project: firm?.min_project != null ? String(firm.min_project) : "",
        hourly_rate: firm?.hourly_rate ?? "",
        locations: locations.length ? locations : [{ country: "", city: "", street: "", phone: "", employees: "" }],
        services: (firm?.provider_services ?? []).map((s: { category_id: number; focus_pct: number }) => ({ category_id: s.category_id, focus_pct: s.focus_pct })),
      }}
    />
  );
}
