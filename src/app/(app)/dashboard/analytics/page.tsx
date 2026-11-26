import { BarList, DayBars, PageHead, Stat, dayRange } from "@/components/dash-charts";
import { isoDaysAgo } from "@/lib/dates";
import { requireFirm } from "@/lib/firm";

export const metadata = { title: "Performance analytics" };

export default async function Analytics() {
  const { supabase, firm } = await requireFirm("/dashboard/analytics");
  const since = isoDaysAgo(90);
  const [{ data: views }, { data: quotes }, { data: invites }, { data: responses }, { data: stats }] = await Promise.all([
    supabase.from("profile_views").select("day, views").eq("provider_id", firm.id).gte("day", since),
    supabase.from("quote_requests").select("created_at").eq("provider_id", firm.id).gte("created_at", since),
    supabase.from("project_matches").select("project_id").eq("provider_id", firm.id).eq("invited", true),
    supabase.from("project_responses").select("project_id").eq("provider_id", firm.id),
    supabase.from("provider_stats").select("*").eq("provider_id", firm.id).maybeSingle(),
  ]);
  const viewDays = dayRange(90, (views ?? []).map((v) => ({ day: v.day, value: v.views })), isoDaysAgo);
  const qByDay = new Map<string, number>();
  for (const q of quotes ?? []) { const d = q.created_at.slice(0, 10); qByDay.set(d, (qByDay.get(d) ?? 0) + 1); }
  const quoteDays = dayRange(90, [...qByDay].map(([day, value]) => ({ day, value })), isoDaysAgo);
  const totalViews = viewDays.reduce((a, d) => a + d.value, 0);
  const totalQuotes = quotes?.length ?? 0;
  const conv = totalViews ? ((totalQuotes / totalViews) * 100).toFixed(1) + "%" : "–";
  const replyRate = invites?.length ? Math.round(((responses?.length ?? 0) / invites.length) * 100) + "%" : "–";
  const week = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((label, i) => ({
    label, value: viewDays.filter((d) => (new Date(d.day).getUTCDay() + 6) % 7 === i).reduce((a, d) => a + d.value, 0),
  }));

  return (
    <div className="space-y-8">
      <PageHead title="Performance analytics" intro="The last 90 days on Vettd: who looked, who asked for a quote, and how fast you replied." />
      <div className="grid gap-3 sm:grid-cols-4">
        <Stat label="Profile views" value={totalViews} sub="90 days" />
        <Stat label="Quote requests" value={totalQuotes} sub="90 days" />
        <Stat label="Views to quote" value={conv} />
        <Stat label="Invitation reply rate" value={replyRate} sub={`${responses?.length ?? 0} of ${invites?.length ?? 0}`} />
      </div>
      <section className="card p-6">
        <h2 className="font-display text-2xl">Profile views</h2>
        <div className="mt-4"><DayBars days={viewDays} label="Profile views, 90 days" /></div>
      </section>
      <section className="card p-6">
        <h2 className="font-display text-2xl">Quote requests</h2>
        <div className="mt-4"><DayBars days={quoteDays} label="Quote requests, 90 days" /></div>
      </section>
      <div className="grid gap-4 md:grid-cols-2">
        <section className="card p-6">
          <h2 className="font-display text-xl">Views by weekday</h2>
          <div className="mt-4"><BarList rows={week} empty="No views yet." /></div>
        </section>
        <section className="card p-6">
          <h2 className="font-display text-xl">Your score</h2>
          <p className="mt-3 font-display text-5xl tabular-nums">{stats?.rank_score ?? 0}</p>
          <p className="mt-2 text-sm text-muted">From {stats?.review_count ?? 0} published reviews averaging {stats?.avg_rating ?? "–"}. Only reviews change it.</p>
        </section>
      </div>
    </div>
  );
}
