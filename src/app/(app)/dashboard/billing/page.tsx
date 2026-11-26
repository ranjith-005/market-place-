import { PageHead } from "@/components/dash-charts";
import { requireFirm } from "@/lib/firm";

export const metadata = { title: "Billing and plan" };

export default async function Billing() {
  const { supabase, firm } = await requireFirm("/dashboard/billing");
  const { data: slots } = await supabase.from("sponsorships").select("id, tier, starts_on, ends_on, categories(name)").eq("provider_id", firm.id).order("starts_on", { ascending: false });
  const today = new Date().toISOString().slice(0, 10);
  const verified = firm.verified_tier !== "none";

  return (
    <div className="space-y-8">
      <PageHead title="Billing and plan" intro="Listing on Vettd is free. The two optional extras below never change your score or your rank." />
      <div className="grid gap-4 md:grid-cols-3">
        <div className="card border-brand/40 p-6">
          <p className="text-sm text-brand">Your plan</p>
          <h2 className="mt-1 font-display text-2xl">Free listing</h2>
          <p className="mt-2 text-sm text-muted">Profile, reviews, quote requests, project invitations and analytics. No card needed.</p>
        </div>
        <div className="card p-6">
          <p className="text-sm text-muted">Optional</p>
          <h2 className="mt-1 font-display text-2xl">Verified badge</h2>
          <p className="mt-2 text-sm text-muted">We check your business registration and phone three of your reviewers.</p>
          {verified ? <p className="mt-4 text-sm text-good">✓ Verified ({firm.verified_tier})</p> : <a href="mailto:verify@vettd.example?subject=Verification" className="btn-ghost mt-4">Ask for verification</a>}
        </div>
        <div className="card p-6">
          <p className="text-sm text-muted">Optional</p>
          <h2 className="mt-1 font-display text-2xl">Sponsored slot</h2>
          <p className="mt-2 text-sm text-muted">A labelled card above a directory&apos;s ranked list. Paying never changes a score.</p>
          <a href="mailto:sales@vettd.example?subject=Sponsored%20slot" className="btn-ghost mt-4">Talk to us</a>
        </div>
      </div>

      <section>
        <h2 className="font-display text-2xl">Sponsorship history</h2>
        <div className="mt-3 overflow-x-auto rounded-xl border border-line">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead className="bg-card text-muted"><tr>{["Directory", "Tier", "From", "To", "Status"].map((h) => <th key={h} className="p-3 font-medium">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-line">
              {(slots ?? []).map((s) => {
                const live = s.starts_on <= today && (!s.ends_on || s.ends_on >= today);
                return (
                  <tr key={s.id}>
                    <td className="p-3">{(s.categories as unknown as { name: string } | null)?.name ?? "All"}</td>
                    <td className="p-3">{s.tier}</td>
                    <td className="p-3 tabular-nums">{s.starts_on}</td>
                    <td className="p-3 tabular-nums">{s.ends_on ?? "Open"}</td>
                    <td className="p-3">{live ? <span className="text-brand">Running</span> : <span className="text-muted">Ended</span>}</td>
                  </tr>
                );
              })}
              {!slots?.length && <tr><td colSpan={5} className="p-4 text-muted">No sponsorships. You&apos;ve never been charged.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
