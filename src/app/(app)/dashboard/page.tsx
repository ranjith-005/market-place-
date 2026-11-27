import Link from "next/link";
import { redirect } from "next/navigation";
import { DayBars, HealthRing, Stat, dayRange } from "@/components/dash-charts";
import { isoDaysAgo } from "@/lib/dates";
import { NextSteps } from "@/components/next-steps";
import { getMyFirm } from "@/lib/firm";

export const metadata = { title: "Dashboard" };

type Task = { id: string; title: string; why: string; href: string; done: boolean };

export default async function Dashboard({ searchParams }: PageProps<"/dashboard">) {
  const { supabase, user, profile, firm } = await getMyFirm();
  const { saved } = await searchParams;

  // Buyers have their own dashboard; this page is the firm's.
  if (!firm) redirect("/dashboard/buyer");

  const [{ data: views }, { count: quoteCount }, { data: reviews }, { count: pkgCount }, { data: stats }, { data: services }, { count: locCount }, { count: portfolioCount }] = await Promise.all([
    supabase.from("profile_views").select("day, views").eq("provider_id", firm.id).gte("day", isoDaysAgo(60)),
    supabase.from("quote_requests").select("id", { count: "exact", head: true }).eq("provider_id", firm.id),
    supabase.from("reviews").select("id, provider_response").eq("provider_id", firm.id).eq("status", "published"),
    supabase.from("provider_packages").select("id", { count: "exact", head: true }).eq("provider_id", firm.id),
    supabase.from("provider_stats").select("*").eq("provider_id", firm.id).maybeSingle(),
    supabase.from("provider_services").select("focus_pct").eq("provider_id", firm.id),
    supabase.from("provider_locations").select("id", { count: "exact", head: true }).eq("provider_id", firm.id),
    supabase.from("portfolio_items").select("id", { count: "exact", head: true }).eq("provider_id", firm.id),
  ]);
  const { count: myReplies } = await supabase.from("quote_messages").select("id", { count: "exact", head: true }).eq("sender_id", user.id);
  const days = dayRange(60, (views ?? []).map((v) => ({ day: v.day, value: v.views })), isoDaysAgo);
  const views30 = days.slice(30).reduce((a, d) => a + d.value, 0);
  const svcTotal = (services ?? []).reduce((a, s) => a + s.focus_pct, 0);
  const reviewCount = reviews?.length ?? 0;
  const unanswered = (reviews ?? []).filter((r) => !r.provider_response).length;

  const tasks: Task[] = [
    { id: "about", title: "Write a full description", why: "Profiles with 150+ words get more quote requests.", href: "/dashboard/profile?section=company", done: (firm.description?.length ?? 0) >= 150 && !!firm.tagline },
    { id: "contact", title: "Add your website and sales email", why: "Quote requests are sent to your sales email.", href: "/dashboard/profile?section=company", done: !!firm.website && !!firm.sales_email },
    { id: "rate", title: "Set your minimum project and rate", why: "Buyers filter the directory by budget.", href: "/dashboard/profile?section=clients_ideal", done: firm.min_project != null && !!firm.hourly_rate },
    { id: "loc", title: "Add your headquarters", why: "Buyers search by country and city.", href: "/dashboard/profile?section=locations", done: (locCount ?? 0) > 0 || !!firm.hq_city },
    { id: "svc", title: "Split your service lines to 100%", why: "Each service at 10% or more puts you in that directory.", href: "/dashboard/profile?section=services", done: svcTotal === 100 },
    { id: "portfolio", title: "Add a case study", why: "Buyers want to see work like theirs.", href: "/dashboard/projects/new", done: (portfolioCount ?? 0) > 0 },
    { id: "pkg", title: "Publish a package with a starting price", why: "Fixed-price packages answer the first question buyers ask.", href: "/dashboard/packages", done: (pkgCount ?? 0) > 0 },
    { id: "rev1", title: "Get your first client review", why: "Reviews are 100% of your score.", href: "/dashboard/reviews", done: reviewCount >= 1 },
    { id: "rev3", title: "Reach three reviews", why: "Your score grows with review count, up to a cap.", href: "/dashboard/reviews", done: reviewCount >= 3 },
    { id: "reply", title: "Reply to every review", why: "A short public reply shows buyers you listen.", href: "/dashboard/reviews", done: reviewCount > 0 && unanswered === 0 },
    { id: "verify", title: "Ask for the Verified badge", why: "We check your registration and phone three reviewers.", href: "/dashboard/billing", done: firm.verified_tier !== "none" },
  ];
  const todo = tasks.filter((t) => !t.done);
  const doneTasks = tasks.filter((t) => t.done);
  const health = Math.round((doneTasks.length / tasks.length) * 100);
  const profileTasks = tasks.filter((t) => ["about", "contact", "rate", "loc", "svc"].includes(t.id));
  const steps = [
    { label: "Listed", href: "/list-your-firm", done: Boolean(firm.submitted_at) || firm.published },
    { label: "Approved", href: "/dashboard", done: firm.published },
    { label: "Profile complete", href: profileTasks.find((t) => !t.done)?.href ?? "/dashboard/profile", done: profileTasks.every((t) => t.done) },
    { label: "First case study", href: "/dashboard/projects/new", done: (portfolioCount ?? 0) > 0 },
    { label: "First review", href: "/dashboard/reviews", done: reviewCount >= 1 },
    { label: "Answer leads", href: "/dashboard/leads", done: (quoteCount ?? 0) > 0 && (myReplies ?? 0) > 0 },
  ];

  return (
    <div className="space-y-12">
      {!firm.published && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand/30 bg-brand/10 p-4 text-sm">
          <p>
            {firm.submitted_at
              ? "Your profile is in review and not shown in the directory yet. We usually finish within two working days."
              : "Your profile is a draft. Finish the steps and submit it for review."}
          </p>
          {!firm.submitted_at && <a href="/list-your-firm" className="btn-primary min-h-9 px-4 text-sm">Finish profile</a>}
        </div>
      )}
      {saved && <div className="rounded-lg bg-good/10 p-4 text-sm text-good">Saved.</div>}

      <section>
        <h1 className="font-display text-4xl">Welcome, {profile?.full_name ?? user.email}</h1>
        <div className="mt-6 grid gap-4 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          <div className="card flex flex-wrap items-center gap-6 p-6">
            <HealthRing pct={health} />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted">Profile health</p>
              {todo[0] ? (
                <>
                  <h2 className="mt-1 font-display text-2xl">Next: {todo[0].title.toLowerCase()}</h2>
                  <p className="mt-1 text-sm text-muted">{todo[0].why}</p>
                  <a href={todo[0].href} className="mt-3 inline-block text-sm font-medium text-brand underline underline-offset-4">Do it now →</a>
                </>
              ) : (
                <h2 className="mt-1 font-display text-2xl">Everything is done. Nice work.</h2>
              )}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Stat label="Profile views, 30 days" value={views30} />
            <Stat label="Leads" value={quoteCount ?? 0} />
            <Stat label="Published reviews" value={stats?.review_count ?? 0} />
            <Stat label="Vettd score" value={stats?.rank_score ?? 0} />
          </div>
        </div>
        {firm.published && (
          <p className="mt-4 text-sm text-muted">Live at <Link href={`/provider/${firm.slug}`} className="text-brand underline">/provider/{firm.slug}</Link></p>
        )}
      </section>

      <NextSteps title="Getting your firm found" steps={steps} />

      <section className="card p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-2xl">Overview</h2>
          <Link href="/dashboard/analytics" className="text-sm text-brand underline underline-offset-4">Full analytics</Link>
        </div>
        <p className="mt-1 text-sm text-muted">Profile views, last 60 days</p>
        <div className="mt-4"><DayBars days={days} label="Profile views, last 60 days" /></div>
      </section>

      <section>
        <h2 className="font-display text-2xl">Recommended tasks</h2>
        <p className="mt-1 text-sm text-muted">To do ({todo.length}) · Done ({doneTasks.length})</p>
        <ul className="mt-4 divide-y divide-line rounded-xl border border-line bg-card">
          {todo.map((t) => (
            <li key={t.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="min-w-0">
                <p className="font-medium">{t.title}</p>
                <p className="text-sm text-muted">{t.why}</p>
              </div>
              <a href={t.href} className="btn-ghost min-h-9 px-4 text-sm">Start</a>
            </li>
          ))}
          {!todo.length && <li className="p-4 text-sm text-muted">Nothing left to do.</li>}
        </ul>
        {doneTasks.length > 0 && (
          <details className="mt-3 text-sm">
            <summary className="cursor-pointer text-muted hover:text-ink">Show done tasks ({doneTasks.length})</summary>
            <ul className="mt-2 space-y-1 pl-1">
              {doneTasks.map((t) => <li key={t.id} className="text-muted"><span className="text-brand">✓</span> {t.title}</li>)}
            </ul>
          </details>
        )}
      </section>

    </div>
  );
}
