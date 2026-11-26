import { signOut } from "@/app/actions";
import { DashNav, type NavGroup } from "@/components/dash-nav";
import { getMyFirm } from "@/lib/firm";

// Firm owners get the sidebar on every dashboard page; buyers see the page alone.
export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { supabase, firm } = await getMyFirm();
  if (!firm) return children;

  const [{ count: invites }, { count: quotes }, { count: reviews }] = await Promise.all([
    supabase.from("project_matches").select("project_id", { count: "exact", head: true }).eq("provider_id", firm.id).eq("invited", true),
    supabase.from("quote_requests").select("id", { count: "exact", head: true }).eq("provider_id", firm.id),
    supabase.from("reviews").select("id", { count: "exact", head: true }).eq("provider_id", firm.id).eq("status", "published"),
  ]);
  const status = firm.published ? "Published" : firm.submitted_at ? "In review" : "Draft";

  const groups: NavGroup[] = [
    { group: "Overview", items: [
      { href: "/dashboard", label: "Dashboard" },
      { href: "/dashboard/profile", label: "Edit profile" },
      { href: "/dashboard/projects", label: "Projects", tag: "NEW" },
      { href: "/dashboard/reviews", label: "Reviews", n: reviews ?? 0, sub: true },
      { href: "/dashboard/portfolio", label: "Portfolio", sub: true },
      { href: "/messages", label: "Messages" },
      { href: "/dashboard/inquiries", label: "Project inquiries", n: (invites ?? 0) },
      { href: "/dashboard/recognition", label: "Industry recognition" },
      { href: "/dashboard/packages", label: "Packages" },
    ] },
    { group: "Performance", items: [
      { href: "/dashboard/ai-visibility", label: "AI visibility" },
      { href: "/dashboard/analytics", label: "Performance analytics" },
      { href: "/dashboard/leads", label: "Leads", n: quotes ?? 0 },
      { href: "/dashboard/audience", label: "Audience insights" },
    ] },
    { group: "Marketing", items: [{ href: "/dashboard/collateral", label: "Marketing collateral" }] },
    { group: "Account", items: [
      { href: "/dashboard/team", label: "Team members" },
      { href: "/dashboard/billing", label: "Billing and plan" },
      { href: "/dashboard/faq", label: "Provider FAQs" },
    ] },
  ];

  return (
    <div className="grid gap-10 lg:grid-cols-[240px_minmax(0,1fr)]">
      <aside className="min-w-0 lg:sticky lg:top-32 lg:max-h-[calc(100dvh-9rem)] lg:self-start lg:overflow-y-auto">
        <div className="flex items-center gap-3">
          <div className="grid size-12 place-items-center rounded-lg bg-surface font-display text-xl text-brand" aria-hidden>{firm.name.slice(0, 1)}</div>
          <div className="min-w-0">
            <p className="truncate font-medium">{firm.name}</p>
            <p className="text-xs text-muted">Profile: <span className={firm.published ? "text-good" : "text-brand"}>{status}</span></p>
          </div>
        </div>
        <DashNav groups={groups} />
        <form action={signOut} className="mt-6 hidden lg:block"><button className="text-sm text-muted hover:text-ink">Sign out</button></form>
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
