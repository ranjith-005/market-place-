import Link from "next/link";
import { notFound } from "next/navigation";
import { moderateReview } from "@/app/actions";
import { publishFirm } from "@/app/actions-onboarding";
import { getUser } from "@/lib/supabase/server";

export const metadata = { title: "Moderation" };

export default async function Moderation() {
  const { supabase, profile } = await getUser();
  if (profile?.role !== "admin") notFound();
  const { data: queue } = await supabase
    .from("reviews")
    .select("*, providers(name, slug)")
    .eq("status", "pending")
    .order("created_at");
  const { data: firms } = await supabase
    .from("providers")
    .select("id, name, slug, website, hq_city, hq_country, tagline, submitted_at")
    .eq("published", false)
    .not("submitted_at", "is", null)
    .order("submitted_at");

  return (
    <div>
      <h1 className="font-display text-3xl font-semibold">New firm listings</h1>
      <p className="mt-1 text-muted">{firms?.length ?? 0} waiting. Check the website and company registration before publishing.</p>
      <div className="mt-6 mb-12 space-y-3">
        {(firms ?? []).map((f) => (
          <article key={f.id} className="card flex flex-wrap items-center justify-between gap-3 p-5 text-sm">
            <div className="min-w-0">
              <p className="font-semibold">{f.name} <span className="font-normal text-muted">· {f.hq_city}, {f.hq_country}</span></p>
              <p className="text-muted">{f.tagline} · {f.website && <a href={f.website} className="text-brand underline" rel="noreferrer nofollow" target="_blank">{f.website}</a>}</p>
            </div>
            <form action={publishFirm}><input type="hidden" name="id" value={f.id} /><input type="hidden" name="publish" value="1" /><button className="btn-primary">Publish</button></form>
          </article>
        ))}
      </div>
      <h2 className="font-display text-3xl font-semibold">Review moderation</h2>
      <p className="mt-1 text-muted">{queue?.length ?? 0} waiting. Verify only after confirming the reviewer worked with the firm.</p>
      <div className="mt-6 space-y-4">
        {(queue ?? []).map((r) => (
          <article key={r.id} className="card p-5 text-sm">
            <p className="font-semibold">
              {r.project_title} → <Link href={`/provider/${r.providers?.slug}`} className="text-brand">{r.providers?.name}</Link>
            </p>
            <p className="text-muted">
              {r.reviewer_name}, {r.reviewer_title} at {r.reviewer_company} · overall {Number(r.overall).toFixed(1)} · Q{r.rating_quality} S{r.rating_schedule} C{r.rating_cost} R{r.rating_refer}
            </p>
            <p className="mt-2">{r.background}</p>
            <p className="mt-1">{r.outcome}</p>
            <form action={moderateReview} className="mt-3 flex flex-wrap gap-2">
              <input type="hidden" name="id" value={r.id} />
              <button name="action" value="verify" className="btn-primary">Publish as verified</button>
              <button name="action" value="publish" className="btn-ghost">Publish unverified</button>
              <button name="action" value="reject" className="btn-ghost text-bad">Reject</button>
            </form>
          </article>
        ))}
      </div>
    </div>
  );
}
