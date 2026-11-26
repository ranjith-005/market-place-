import { respondToReview } from "@/app/actions";
import { PageHead, Stat } from "@/components/dash-charts";
import { CopyButton } from "@/components/copy-button";
import { requireFirm } from "@/lib/firm";

export const metadata = { title: "Reviews" };

export default async function Reviews() {
  const { supabase, firm } = await requireFirm("/dashboard/reviews");
  const { data: reviews } = await supabase.from("reviews")
    .select("id, project_title, reviewer_name, reviewer_title, reviewer_company, overall, rating_quality, rating_schedule, rating_cost, rating_refer, outcome, status, verified, provider_response, created_at")
    .eq("provider_id", firm.id).order("created_at", { ascending: false });
  const { data: statuses } = await supabase.rpc("my_review_statuses");
  const all = reviews ?? [];
  const waiting = ((statuses ?? []) as { status: string }[]).filter((r) => r.status === "pending").length;
  const published = all.filter((r) => r.status === "published");
  const avg = published.length ? (published.reduce((a, r) => a + Number(r.overall), 0) / published.length).toFixed(1) : "–";
  const link = `/review/new?provider=${firm.slug}`;

  return (
    <div>
      <PageHead title="Reviews" intro="Reviews are the whole of your Vettd score. Send past clients your link; our team checks each review before it's published." />
      <div className="grid gap-3 sm:grid-cols-4">
        <Stat label="Published" value={published.length} />
        <Stat label="Waiting for our check" value={waiting} />
        <Stat label="Average rating" value={avg} sub="out of 5" />
        <Stat label="Verified by phone" value={published.filter((r) => r.verified).length} />
      </div>

      <div className="card mt-6 flex flex-wrap items-center justify-between gap-4 p-5">
        <div className="min-w-0">
          <h2 className="font-display text-xl">Request a review</h2>
          <p className="mt-1 text-sm text-muted">Send this link to a client you finished a project with. They can fill in a form or answer by chat.</p>
          <code className="mt-2 inline-block break-all rounded bg-surface px-2 py-1 text-sm">{link}</code>
        </div>
        <CopyButton text={link} />
      </div>

      <h2 className="mt-10 font-display text-2xl">All reviews</h2>
      <div className="mt-3 space-y-3">
        {all.map((r) => (
          <article key={r.id} className="card p-5 text-sm">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-medium">{r.project_title}</p>
                <p className="text-muted">{r.reviewer_name}, {r.reviewer_title} at {r.reviewer_company} · {new Date(r.created_at).toLocaleDateString("en-GB")}</p>
              </div>
              <div className="flex items-center gap-2">
                {r.verified && <span className="chip text-good">Verified</span>}
                <span className="chip">{r.status}</span>
                <span className="font-display text-2xl tabular-nums">{Number(r.overall).toFixed(1)}</span>
              </div>
            </div>
            <p className="mt-2 text-muted">Quality {r.rating_quality} · Schedule {r.rating_schedule} · Cost {r.rating_cost} · Would refer {r.rating_refer}</p>
            {r.outcome && <p className="mt-2">{r.outcome}</p>}
            {r.status === "published" && (
              <form action={respondToReview} className="mt-3 space-y-2">
                <input type="hidden" name="review" value={r.id} />
                <label className="label" htmlFor={`rr-${r.id}`}>Your public reply</label>
                <textarea id={`rr-${r.id}`} name="response" defaultValue={r.provider_response ?? ""} rows={2} className="input" />
                <button className="btn-ghost">Save reply</button>
              </form>
            )}
          </article>
        ))}
        {!all.length && <p className="card p-6 text-muted">No reviews yet. Send your first client the link above.</p>}
      </div>
    </div>
  );
}
