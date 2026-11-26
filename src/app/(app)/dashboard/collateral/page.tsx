import { headers } from "next/headers";
import { CopyButton } from "@/components/copy-button";
import { PageHead } from "@/components/dash-charts";
import { requireFirm } from "@/lib/firm";

export const metadata = { title: "Marketing collateral" };

export default async function Collateral() {
  const { supabase, firm } = await requireFirm("/dashboard/collateral");
  const { data: stats } = await supabase.from("provider_stats").select("avg_rating, review_count").eq("provider_id", firm.id).maybeSingle();
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
  const profile = `${origin}/provider/${firm.slug}`;
  const reviewLink = `${origin}/review/new?provider=${firm.slug}`;
  const rating = stats?.avg_rating ? Number(stats.avg_rating).toFixed(1) : "–";
  const count = stats?.review_count ?? 0;

  const badge = `<a href="${profile}" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;gap:10px;padding:10px 14px;border-radius:10px;background:#17313b;color:#ffffff;font:500 14px/1.2 system-ui,sans-serif;text-decoration:none"><span style="color:#5ccb95;font-weight:700">Vettd</span><span>${rating} ★ · ${count} verified reviews</span></a>`;
  const email = `Hi [name],\n\nThanks again for working with us on [project]. Would you share a short review of the work on Vettd? It takes about five minutes, and a person on their team checks it before it's published:\n${reviewLink}\n\nThank you,\n[your name], ${firm.name}`;
  const share = encodeURIComponent(profile);

  return (
    <div className="space-y-8">
      <PageHead title="Marketing collateral" intro="Ready-made pieces to send buyers to your profile and clients to your review form." />

      <section className="card p-6">
        <h2 className="font-display text-2xl">Website badge</h2>
        <p className="mt-1 text-sm text-muted">Paste this HTML into your site footer. It shows your live rating and links to your profile.</p>
        <div className="mt-4 rounded-lg bg-paper p-6" dangerouslySetInnerHTML={{ __html: badge }} />
        <textarea readOnly rows={4} className="input mt-4 font-mono text-xs" value={badge} aria-label="Badge HTML" />
        <div className="mt-3"><CopyButton text={badge} label="Copy HTML" /></div>
      </section>

      <section className="card p-6">
        <h2 className="font-display text-2xl">Review request email</h2>
        <p className="mt-1 text-sm text-muted">Fill in the brackets and send it to a client from the last 24 months.</p>
        <textarea readOnly rows={9} className="input mt-4 text-sm" value={email} aria-label="Email template" />
        <div className="mt-3"><CopyButton text={email} label="Copy email" /></div>
      </section>

      <section className="card p-6">
        <h2 className="font-display text-2xl">Share your profile</h2>
        <code className="mt-3 block break-all rounded bg-surface px-2 py-1 text-sm">{profile}</code>
        <div className="mt-4 flex flex-wrap gap-2">
          <CopyButton text={profile} />
          <a className="btn-ghost" target="_blank" rel="noopener noreferrer" href={`https://www.linkedin.com/sharing/share-offsite/?url=${share}`}>Share on LinkedIn</a>
          <a className="btn-ghost" target="_blank" rel="noopener noreferrer" href={`https://x.com/intent/post?url=${share}&text=${encodeURIComponent(`${firm.name} on Vettd`)}`}>Share on X</a>
        </div>
        {!firm.published && <p className="mt-3 text-sm text-brand">Your profile goes live after our review; links work from then.</p>}
      </section>
    </div>
  );
}
