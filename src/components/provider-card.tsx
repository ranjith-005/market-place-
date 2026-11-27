import Link from "next/link";
import { toggleShortlist } from "@/app/actions-parity";
import type { SearchItem } from "@/lib/queries";
import { FocusBar, Stars, TierBadge, money } from "@/components/ui";

export function CertifiedBadge() {
  return (
    <span
      className="inline-flex items-center rounded-full border border-brand/40 px-2 py-0.5 text-xs font-medium text-brand"
      title="3 or more client-confirmed reviews in the last 24 months, averaging 4.0 or higher"
    >
      Certified
    </span>
  );
}

export function ShortlistButton({ providerId, saved }: { providerId: string; saved: boolean }) {
  return (
    <form action={toggleShortlist}>
      <input type="hidden" name="provider_id" value={providerId} />
      <button className="btn-ghost w-full" aria-pressed={saved}>
        {saved ? "Saved" : "Save"}
      </button>
    </form>
  );
}

export function ProviderCard({
  p,
  rank,
  certified = false,
  saved = false,
  sponsored = false,
  reviewMode = false,
}: {
  p: SearchItem;
  rank?: number;
  certified?: boolean;
  saved?: boolean;
  sponsored?: boolean;
  /** Directory opened from "Write a review": the main button writes a review instead of requesting a quote. */
  reviewMode?: boolean;
}) {
  return (
    <article className={`card card-link grid gap-4 p-5 md:grid-cols-[1fr_260px] ${sponsored ? "border-brand/40" : ""}`}>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          {sponsored ? (
            <span className="rounded bg-surface px-1.5 py-0.5 text-xs font-medium text-muted">Sponsored</span>
          ) : (
            rank !== undefined && <span className="text-sm text-muted">#{rank}</span>
          )}
          <h3 className="font-display text-xl">
            <Link href={`/provider/${p.slug}`} className="hover:text-brand">{p.name}</Link>
          </h3>
          <TierBadge tier={p.verified_tier} />
          {certified && <CertifiedBadge />}
        </div>
        <p className="mt-1 text-sm text-muted">{p.tagline}</p>
        <div className="mt-2 flex items-center gap-2 text-sm">
          <strong>{Number(p.stats.avg_rating).toFixed(1)}</strong>
          <Stars value={Number(p.stats.avg_rating)} />
          <span className="text-muted">
            {p.stats.review_count} reviews · {p.stats.verified_count} verified
          </span>
        </div>
        {p.services && <div className="mt-4"><FocusBar services={p.services} /></div>}
      </div>
      <div className="flex flex-col gap-3 border-t border-line pt-4 text-sm md:border-l md:border-t-0 md:pl-5 md:pt-0">
        <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-muted">
          <dt>Min. project</dt><dd className="text-ink">{money(p.min_project)}</dd>
          <dt>Rate</dt><dd className="text-ink">${p.hourly_rate}/hr</dd>
          <dt>Team</dt><dd className="text-ink">{p.team_size}</dd>
          <dt>HQ</dt><dd className="truncate text-ink">{p.hq_city}</dd>
        </dl>
        <div className="mt-auto flex flex-wrap gap-2 [&>*]:flex-1">
          {reviewMode ? (
            <Link href={`/review/new?provider=${p.slug}`} className="btn-primary basis-full">Write a review</Link>
          ) : (
            <Link href={`/provider/${p.slug}#quote`} className="btn-primary basis-full">Request a quote</Link>
          )}
          <ShortlistButton providerId={p.id} saved={saved} />
          <Link href={`/compare?ids=${p.id}`} className="btn-ghost">Compare</Link>
        </div>
      </div>
    </article>
  );
}
