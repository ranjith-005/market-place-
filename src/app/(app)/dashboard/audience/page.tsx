import { BarList, PageHead } from "@/components/dash-charts";
import { requireFirm } from "@/lib/firm";

export const metadata = { title: "Audience insights" };

const tally = (vals: (string | null | undefined)[]) => {
  const m = new Map<string, number>();
  for (const v of vals) if (v) m.set(v, (m.get(v) ?? 0) + 1);
  return [...m].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
};

export default async function Audience() {
  const { supabase, firm } = await requireFirm("/dashboard/audience");
  const [{ data: quotes }, { data: invites }, { data: reviews }] = await Promise.all([
    supabase.from("quote_requests").select("budget, timeline, company").eq("provider_id", firm.id),
    supabase.from("project_matches").select("projects(budget, timeline, categories(name))").eq("provider_id", firm.id).eq("invited", true),
    supabase.from("reviews").select("project_budget, reviewer_title, categories:service_category_id(name)").eq("provider_id", firm.id).eq("status", "published"),
  ]);
  const projects = (invites ?? []).map((i) => i.projects as unknown as { budget: string; timeline: string; categories: { name: string } | null } | null).filter(Boolean);
  const budgets = tally([...(quotes ?? []).map((q) => q.budget), ...projects.map((p) => p!.budget)]);
  const timelines = tally([...(quotes ?? []).map((q) => q.timeline), ...projects.map((p) => p!.timeline)]);
  const services = tally([...projects.map((p) => p!.categories?.name), ...(reviews ?? []).map((r) => (r.categories as unknown as { name: string } | null)?.name)]);
  const roles = tally((reviews ?? []).map((r) => r.reviewer_title));
  const total = (quotes?.length ?? 0) + projects.length;

  return (
    <div>
      <PageHead title="Audience insights" intro={`What the buyers who contact you are looking for, from ${total} quote requests and project invitations, and who reviews you.`} />
      <div className="grid gap-4 md:grid-cols-2">
        <section className="card p-6"><h2 className="font-display text-xl">Budgets buyers bring</h2><div className="mt-4"><BarList rows={budgets} empty="No requests yet." /></div></section>
        <section className="card p-6"><h2 className="font-display text-xl">When they want to start</h2><div className="mt-4"><BarList rows={timelines} empty="No requests yet." /></div></section>
        <section className="card p-6"><h2 className="font-display text-xl">Services they ask you for</h2><div className="mt-4"><BarList rows={services} empty="No projects or reviews yet." /></div></section>
        <section className="card p-6"><h2 className="font-display text-xl">Who reviews you</h2><div className="mt-4"><BarList rows={roles.slice(0, 8)} empty="No published reviews yet." /></div></section>
      </div>
    </div>
  );
}
