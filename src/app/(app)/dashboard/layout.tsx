import { signOut } from "@/app/actions";
import { DashNav, type NavGroup } from "@/components/dash-nav";
import { FirmShell } from "@/components/firm-shell";
import { peekMyFirm } from "@/lib/firm";

// Firm owners get the sidebar on firm pages; the buyer dashboard and visitors see the page alone.
export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { supabase, firm } = await peekMyFirm();
  if (!firm) return children;

  const [{ count: invites }, { count: quotes }, { count: reviews }] = await Promise.all([
    supabase.from("project_matches").select("project_id", { count: "exact", head: true }).eq("provider_id", firm.id).eq("invited", true).is("archived_at", null),
    supabase.from("quote_requests").select("id", { count: "exact", head: true }).eq("provider_id", firm.id),
    supabase.from("reviews").select("id", { count: "exact", head: true }).eq("provider_id", firm.id).eq("status", "published"),
  ]);
  const status = firm.published ? "Published" : firm.submitted_at ? "In review" : "Draft";

  const groups: NavGroup[] = [
    { group: "Your firm", items: [
      { href: "/dashboard", label: "Dashboard" },
      { href: "/dashboard/profile", label: "Edit profile" },
      { href: "/dashboard/projects", label: "Case studies" },
      { href: "/dashboard/reviews", label: "Reviews", n: reviews ?? 0 },
      { href: "/dashboard/packages", label: "Packages" },
      { href: "/dashboard/recognition", label: "Industry recognition" },
    ] },
    { group: "Inbox", items: [
      { href: "/messages", label: "Conversations" },
      { href: "/dashboard/inquiries", label: "Project invitations", n: invites ?? 0 },
      { href: "/dashboard/leads", label: "Leads", n: quotes ?? 0 },
    ] },
    { group: "Performance", items: [
      { href: "/dashboard/analytics", label: "Analytics" },
      { href: "/dashboard/ai-visibility", label: "AI visibility" },
      { href: "/dashboard/audience", label: "Audience insights" },
      { href: "/dashboard/collateral", label: "Marketing collateral" },
    ] },
    { group: "Account", items: [
      { href: "/dashboard/team", label: "Team members" },
      { href: "/dashboard/billing", label: "Billing and plan" },
      { href: "/dashboard/faq", label: "Provider FAQs" },
    ] },
  ];

  return (
    <FirmShell sidebar={
      <aside className="dash-side min-w-0 rounded-2xl bg-head p-4 text-head-ink lg:sticky lg:top-32 lg:max-h-[calc(100dvh-9rem)] lg:self-start lg:overflow-y-auto">
        <div className="flex items-center gap-3">
          <div className="grid size-12 place-items-center rounded-xl bg-brand font-display text-xl font-semibold text-brand-ink" aria-hidden>{firm.name.slice(0, 1)}</div>
          <div className="min-w-0">
            <p className="truncate font-semibold text-white">{firm.name}</p>
            <p className="text-xs text-white/60">Profile: <span className={firm.published ? "text-emerald-400" : "text-sky-300"}>{status}</span></p>
          </div>
        </div>
        <DashNav groups={groups} />
        <form action={signOut} className="mt-6 hidden lg:block"><button className="text-sm text-white/60 hover:text-white">Sign out</button></form>
      </aside>
    }>{children}</FirmShell>
  );
}
