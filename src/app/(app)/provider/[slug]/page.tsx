import Link from "next/link";
import { notFound } from "next/navigation";
import { QuoteForm } from "@/components/forms";
import { FocusBar, Stars, TierBadge, money } from "@/components/ui";
import { CertifiedBadge, ShortlistButton } from "@/components/provider-card";
import { ShareButton } from "@/components/share-button";
import { getBadges, getProvider, getShortlistIds } from "@/lib/queries";
import { getReviewSummary } from "@/lib/summary";
import { createClient } from "@/lib/supabase/server";

export async function generateMetadata({ params }: PageProps<"/provider/[slug]">) {
  const data = await getProvider((await params).slug);
  return { title: data ? `${data.provider.name} reviews` : "Not found" };
}

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

export default async function ProviderPage({ params, searchParams }: PageProps<"/provider/[slug]">) {
  const { slug } = await params;
  const { reviewed } = await searchParams;
  const data = await getProvider(slug);
  if (!data) notFound();
  const { provider: p, stats, reviews } = data;
  const supabase = await createClient();
  const [badges, saved, { data: packages }, summary] = await Promise.all([
    getBadges([p.id]),
    getShortlistIds(),
    supabase.from("provider_packages").select("*").eq("provider_id", p.id).order("position"),
    getReviewSummary(p.id, p.name, reviews),
    supabase.rpc("record_view", { provider: p.id }),
  ]);
  const badge = badges.get(p.id);
  const services = (p.provider_services as { focus_pct: number; categories: { name: string } }[])
    .map((s) => ({ name: s.categories.name, focus_pct: s.focus_pct }))
    .sort((a, b) => b.focus_pct - a.focus_pct);
  const breakdown: [string, number][] = [
    ["Quality", avg(reviews.map((r) => r.rating_quality))],
    ["Schedule", avg(reviews.map((r) => r.rating_schedule))],
    ["Cost", avg(reviews.map((r) => r.rating_cost))],
    ["Would refer", avg(reviews.map((r) => r.rating_refer))],
  ];

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
      <div className="min-w-0 space-y-8">
        {reviewed && (
          <div className="rounded-lg bg-good/10 p-4 text-sm text-good">
            Thanks! Your review is in the moderation queue and will appear once a person has checked it.
          </div>
        )}
        <header>
          <div className="flex flex-wrap items-center gap-3">
            <div className="grid size-14 place-items-center rounded-xl bg-brand font-display text-2xl text-brand-ink">
              {p.name[0]}
            </div>
            <div>
              <h1 className="font-display text-3xl font-semibold">{p.name}</h1>
              <p className="text-muted">{p.tagline}</p>
            </div>
            <TierBadge tier={p.verified_tier} />
            {badge?.certified && <CertifiedBadge />}
            {badge?.sponsored && <span className="rounded bg-surface px-1.5 py-0.5 text-xs font-medium text-muted">Sponsored</span>}
            <div className="ml-auto flex gap-2">
              <ShortlistButton providerId={p.id} saved={saved.has(p.id)} />
              <ShareButton />
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <strong className="text-2xl">{Number(stats?.avg_rating ?? 0).toFixed(1)}</strong>
            <Stars value={Number(stats?.avg_rating ?? 0)} size="lg" />
            <span className="text-sm text-muted">
              {stats?.review_count ?? 0} reviews · {stats?.verified_count ?? 0} verified · Vettd score {stats?.rank_score ?? 0}/100
            </span>
          </div>
        </header>

        <section className="card grid gap-4 p-5 sm:grid-cols-4">
          {[
            ["Min. project", money(p.min_project)],
            ["Hourly rate", `$${p.hourly_rate}`],
            ["Team size", p.team_size],
            ["Founded", p.founded],
            ["Headquarters", [p.hq_city, p.hq_country].filter(Boolean).join(", ")],
          ].map(([k, v]) => (
            <div key={k as string}>
              <p className="text-xs uppercase tracking-wide text-muted">{k}</p>
              <p className="font-medium">{v ?? "—"}</p>
            </div>
          ))}
        </section>

        <section>
          <h2 className="font-display text-xl font-semibold">About</h2>
          <p className="mt-2 whitespace-pre-line text-muted">{p.description}</p>
          {p.website && (
            <a href={p.website} rel="nofollow noopener" target="_blank" className="mt-2 inline-block text-sm text-brand underline">
              Visit website
            </a>
          )}
        </section>

        {summary && (
          <section className="card p-5">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="font-display text-xl">What clients say</h2>
              <span className="text-xs text-muted">AI summary of {reviews.length} published reviews</span>
            </div>
            <p className="mt-2">{summary.headline}</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <h3 className="text-sm font-medium text-good">Strengths</h3>
                <ul className="mt-1 list-disc pl-5 text-sm">{summary.strengths.map((s) => <li key={s}>{s}</li>)}</ul>
              </div>
              {summary.watch_outs.length > 0 && (
                <div>
                  <h3 className="text-sm font-medium text-bad">Watch-outs</h3>
                  <ul className="mt-1 list-disc pl-5 text-sm">{summary.watch_outs.map((s) => <li key={s}>{s}</li>)}</ul>
                </div>
              )}
            </div>
          </section>
        )}

        {packages && packages.length > 0 && (
          <section>
            <h2 className="font-display text-xl">Packages and pricing</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              {packages.map((pk: { id: string; name: string; price_from: number; duration: string | null; includes: string | null }) => (
                <div key={pk.id} className="card p-4">
                  <p className="font-medium">{pk.name}</p>
                  <p className="mt-1 text-2xl">from {money(pk.price_from)}</p>
                  <p className="text-sm text-muted">{pk.duration}</p>
                  <p className="mt-2 text-sm">{pk.includes}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        <section>
          <h2 className="font-display text-xl font-semibold">Service focus</h2>
          <div className="card mt-3 p-5"><FocusBar services={services} /></div>
        </section>

        {(p.story || p.industries?.length > 0 || p.client_split?.length > 0 || p.languages?.length > 0 || p.timezone || p.linkedin_url || p.facebook_url || p.x_url || p.video_url || p.custom_urls?.length > 0) && (
          <section className="space-y-4">
            <h2 className="font-display text-xl font-semibold">About the team</h2>
            {p.story && <p className="card whitespace-pre-line p-5">{p.story}</p>}
            <div className="grid gap-4 md:grid-cols-2">
              {[["Industries", p.industries], ["Client size", p.client_split]].map(([label, rows]) =>
                (rows as { name: string; pct: number }[])?.length > 0 ? (
                  <div key={label as string} className="card p-5">
                    <p className="text-sm font-medium">{label as string}</p>
                    <ul className="mt-3 space-y-2 text-sm">
                      {(rows as { name: string; pct: number }[]).map((r) => (
                        <li key={r.name}>
                          <div className="flex justify-between"><span>{r.name}</span><span className="tabular-nums text-muted">{r.pct}%</span></div>
                          <div className="mt-1 h-1.5 rounded-full bg-surface"><div className="h-1.5 origin-left rounded-full bg-brand" style={{ transform: `scaleX(${r.pct / 100})` }} /></div>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null,
              )}
            </div>
            <dl className="card grid gap-x-6 gap-y-2 p-5 text-sm sm:grid-cols-[auto_1fr]">
              {p.languages?.length > 0 && <><dt className="text-muted">Languages</dt><dd>{p.languages.join(", ")}</dd></>}
              {p.timezone && <><dt className="text-muted">Time zone</dt><dd>{p.timezone}</dd></>}
              {(p.linkedin_url || p.facebook_url || p.x_url) && (
                <><dt className="text-muted">Social</dt><dd className="flex flex-wrap gap-3">
                  {[["LinkedIn", p.linkedin_url], ["Facebook", p.facebook_url], ["X", p.x_url]].filter(([, u]) => u).map(([n, u]) => <a key={n} href={u} target="_blank" rel="noopener noreferrer nofollow" className="text-brand underline">{n}</a>)}
                </dd></>
              )}
              {p.video_url && <><dt className="text-muted">Video</dt><dd><a href={p.video_url} target="_blank" rel="noopener noreferrer nofollow" className="text-brand underline">Watch the company video</a></dd></>}
              {p.custom_urls?.length > 0 && (
                <><dt className="text-muted">Links</dt><dd className="flex flex-wrap gap-3">
                  {(p.custom_urls as { label: string; url: string }[]).map((u) => <a key={u.url} href={u.url} target="_blank" rel="noopener noreferrer nofollow" className="text-brand underline">{u.label}</a>)}
                </dd></>
              )}
            </dl>
          </section>
        )}

        {(() => {
          type Item = { id: string; title: string; client_name: string; client_industry: string | null; summary: string; budget: number | null; show_on_profile: boolean; privacy: string; images: string[] | null; challenge: string | null; outcome: string | null; focus_areas: string[] | null };
          const items = ((p.portfolio_items ?? []) as Item[]).filter((it) => it.show_on_profile !== false);
          if (!items.length) return null;
          // cost is only ever shown as a range
          const range = (n: number | null) => (!n ? null : n < 10000 ? "Under $10,000" : n < 50000 ? "$10,000 to $49,999" : n < 200000 ? "$50,000 to $199,999" : "$200,000+");
          return (
            <section>
              <h2 className="font-display text-xl font-semibold">Portfolio</h2>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {items.map((it) => {
                  const client = it.privacy === "keep" ? it.client_name : it.client_industry ? `A ${it.client_industry.toLowerCase()} company` : "Confidential client";
                  const cost = it.privacy === "hide_client_cost" ? null : range(it.budget);
                  return (
                    <article key={it.id} className="card overflow-hidden">
                      {/* eslint-disable-next-line @next/next/no-img-element -- stored as small data URLs until file storage exists */}
                      {it.images?.[0] && <img src={it.images[0]} alt={`${it.title}`} className="aspect-[10/7] w-full object-cover" />}
                      <div className="p-4">
                        <p className="font-medium">{it.title}</p>
                        <p className="text-sm text-muted">{[client, cost].filter(Boolean).join(" · ")}</p>
                        {it.challenge && <p className="mt-2 text-sm"><span className="font-medium">Challenge: </span>{it.challenge}</p>}
                        <p className="mt-2 text-sm">{it.challenge ? <span className="font-medium">Solution: </span> : null}{it.summary}</p>
                        {it.outcome && <p className="mt-2 text-sm"><span className="font-medium">Result: </span>{it.outcome}</p>}
                        {it.focus_areas && it.focus_areas.length > 0 && <div className="mt-3 flex flex-wrap gap-1">{it.focus_areas.map((x) => <span key={x} className="chip">{x}</span>)}</div>}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          );
        })()}

        <section>
          <div className="flex flex-wrap items-end justify-between gap-2">
            <h2 className="font-display text-xl font-semibold">Reviews ({reviews.length})</h2>
            <div className="flex gap-2">
              <Link href={`/review/interview?provider=${p.slug}`} className="btn-ghost">Review by chat</Link>
              <Link href={`/review/new?provider=${p.slug}`} className="btn-ghost">Write a review</Link>
            </div>
          </div>
          {reviews.length > 0 && (
            <div className="card mt-3 grid gap-3 p-5 sm:grid-cols-4">
              {breakdown.map(([k, v]) => (
                <div key={k}>
                  <p className="text-xs text-muted">{k}</p>
                  <p className="font-semibold">{v.toFixed(1)}</p>
                  <div className="mt-1 h-1.5 rounded-full bg-paper">
                    <div className="h-full rounded-full bg-accent" style={{ width: `${(v / 5) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
          <div className="mt-4 space-y-4">
            {reviews.length === 0 && <p className="text-muted">No published reviews yet.</p>}
            {reviews.map((r) => (
              <article key={r.id} className="card p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold">{r.project_title}</h3>
                    <p className="text-sm text-muted">
                      {r.reviewer_name}, {r.reviewer_title} at {r.reviewer_company}
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="flex items-center gap-2"><strong>{Number(r.overall).toFixed(1)}</strong><Stars value={Number(r.overall)} /></div>
                    {r.verified && <p className="text-xs font-semibold text-good">✓ Verified client</p>}
                  </div>
                </div>
                <p className="mt-3 text-xs text-muted">
                  {money(r.project_budget)} · {r.project_months ?? "?"} months · {new Date(r.created_at).toLocaleDateString("en-GB", { month: "short", year: "numeric" })}
                </p>
                <p className="mt-3 text-sm"><span className="font-medium">Background: </span>{r.background}</p>
                <p className="mt-2 text-sm"><span className="font-medium">Outcome: </span>{r.outcome}</p>
                {r.provider_response && (
                  <div className="mt-3 border-l-2 border-brand pl-3 text-sm text-muted">
                    <span className="font-medium text-ink">Response from {p.name}: </span>{r.provider_response}
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>
      </div>

      <aside id="quote" className="lg:sticky lg:top-20 lg:self-start">
        <div className="card p-5">
          <h2 className="font-display text-xl font-semibold">Request a quote</h2>
          <p className="mb-4 mt-1 text-sm text-muted">Free, and no account needed. {p.name} gets your brief directly.</p>
          <QuoteForm providerId={p.id} providerName={p.name} />
        </div>
        <Link href={`/compare?ids=${p.id}`} className="btn-ghost mt-3 w-full">Compare with other firms</Link>
      </aside>
    </div>
  );
}
