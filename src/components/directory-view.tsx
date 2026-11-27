import Link from "next/link";
import { ProviderCard } from "@/components/provider-card";
import { PAGE_SIZE, getBadges, getCategories, getCountries, getShortlistIds, getSponsors, searchProviders } from "@/lib/queries";
import { MIN_PROJECTS, RATES, TEAM_SIZES } from "@/lib/types";
import { money } from "@/components/ui";

type Raw = Record<string, string | string[] | undefined>;
const list = (v: string | string[] | undefined) => (v == null ? [] : Array.isArray(v) ? v : [v]);
const one = (v: string | string[] | undefined) => list(v)[0];

export async function DirectoryView({ category, sp }: { category?: string; sp: Raw }) {
  const filters = {
    q: one(sp.q),
    category,
    rates: list(sp.rate),
    teams: list(sp.team),
    max_min_project: one(sp.budget) ? Number(one(sp.budget)) : undefined,
    country: one(sp.country),
    min_rating: one(sp.rating) ? Number(one(sp.rating)) : undefined,
    verified_only: one(sp.verified) === "1",
    sort: one(sp.sort) ?? "rank",
    page: Math.max(1, Number(one(sp.page) ?? 1) || 1),
  };
  const [result, categories, countries, sponsors, saved] = await Promise.all([
    searchProviders(filters),
    getCategories(),
    getCountries(),
    filters.page === 1 ? getSponsors(category) : Promise.resolve([]),
    getShortlistIds(),
  ]);
  const badges = await getBadges([...result.items, ...sponsors].map((p) => p.id));
  const current = categories.find((c) => c.slug === category);
  const pages = Math.max(1, Math.ceil(result.total / PAGE_SIZE));
  const base = category ? `/directory/${category}` : "/directory";
  const reviewMode = one(sp.review) === "1";

  const pageHref = (n: number) => {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries(sp)) for (const x of list(v)) if (k !== "page") u.append(k, x);
    u.set("page", String(n));
    return `${base}?${u}`;
  };

  return (
    <div>
      <nav className="text-sm text-muted">
        <Link href="/directory">Directory</Link>
        {current && <> / <span className="text-ink">{current.name}</span></>}
      </nav>
      <h1 className="mt-2 font-display text-3xl font-semibold">
        {current ? `Top ${current.name} firms` : filters.q ? `Results for “${filters.q}”` : "All service providers"}
      </h1>
      <p className="mt-1 text-sm text-muted">
        {result.total} firms · ranked by our <Link href="/methodology" className="underline">published score</Link>
        {current && (
          <> · <Link href={`/leaders/${current.slug}`} className="underline">Leaders matrix</Link></>
        )}
      </p>

      {reviewMode && (
        <div role="status" className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand/30 bg-brand/10 p-4 text-sm">
          <p><strong>Writing a review?</strong> Search or filter to find the firm you worked with, then press <strong>Write a review</strong> on its card.</p>
          <Link href={base} className="text-muted underline">Cancel</Link>
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[260px_1fr]">
        <form action={base} className="card h-fit space-y-5 p-5 text-sm">
          {filters.q && <input type="hidden" name="q" value={filters.q} />}
          {reviewMode && <input type="hidden" name="review" value="1" />}
          <div>
            <label className="label" htmlFor="sort">Sort by</label>
            <select id="sort" name="sort" defaultValue={filters.sort} className="input">
              <option value="rank">Vettd score</option>
              <option value="rating">Highest rated</option>
              <option value="reviews">Most reviews</option>
              <option value="name">Name A–Z</option>
            </select>
          </div>
          <div>
            <p className="label">Service: {current?.name ?? "All"}</p>
            <div className="flex flex-wrap gap-1">
              {categories.filter((c) => c.parent_id === null).map((c) => (
                <Link key={c.id} href={`/directory/${c.slug}${reviewMode ? "?review=1" : ""}`} className="chip hover:text-ink">{c.name}</Link>
              ))}
            </div>
          </div>
          <fieldset>
            <legend className="label">Hourly rate (USD)</legend>
            {RATES.map((r) => (
              <label key={r} className="flex items-center gap-2 py-0.5">
                <input type="checkbox" name="rate" value={r} defaultChecked={filters.rates.includes(r)} /> ${r}/hr
              </label>
            ))}
          </fieldset>
          <fieldset>
            <legend className="label">Team size</legend>
            {TEAM_SIZES.map((t) => (
              <label key={t} className="flex items-center gap-2 py-0.5">
                <input type="checkbox" name="team" value={t} defaultChecked={filters.teams.includes(t)} /> {t}
              </label>
            ))}
          </fieldset>
          <div>
            <label className="label" htmlFor="budget">My budget is at least</label>
            <select id="budget" name="budget" defaultValue={one(sp.budget) ?? ""} className="input">
              <option value="">Any</option>
              {MIN_PROJECTS.map((m) => <option key={m} value={m}>{money(m)}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="country">Location</label>
            <select id="country" name="country" defaultValue={filters.country ?? ""} className="input">
              <option value="">Anywhere</option>
              {countries.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="rating">Minimum rating</label>
            <select id="rating" name="rating" defaultValue={one(sp.rating) ?? ""} className="input">
              <option value="">Any</option>
              <option value="4.5">4.5+</option>
              <option value="4">4.0+</option>
              <option value="3.5">3.5+</option>
            </select>
          </div>
          <label className="flex items-center gap-2">
            <input type="checkbox" name="verified" value="1" defaultChecked={filters.verified_only} /> Verified firms only
          </label>
          <div className="flex gap-2">
            <button className="btn-primary flex-1">Apply</button>
            <Link href={base} className="btn-ghost">Reset</Link>
          </div>
        </form>

        <div className="space-y-4">
          {result.items.length === 0 && (
            <div className="card p-10 text-center text-muted">No firms match these filters. Try removing one.</div>
          )}
          {sponsors.length > 0 && (
            <section aria-label="Sponsored firms" className="space-y-3">
              <p className="text-xs text-muted">
                Sponsored placements are paid and shown apart from the ranking. Paying never changes a firm&apos;s score or position below.
              </p>
              {sponsors.map((p) => (
                <ProviderCard key={`s-${p.id}`} p={p} sponsored certified={badges.get(p.id)?.certified} saved={saved.has(p.id)} reviewMode={reviewMode} />
              ))}
              <h2 className="pt-4 font-display text-xl">Ranked by Vettd score</h2>
            </section>
          )}
          {result.items.map((p, i) => (
            <ProviderCard
              key={p.id}
              p={p}
              rank={(filters.page - 1) * PAGE_SIZE + i + 1}
              certified={badges.get(p.id)?.certified}
              saved={saved.has(p.id)}
              reviewMode={reviewMode}
            />
          ))}
          {pages > 1 && (
            <nav className="flex flex-wrap justify-center gap-1 pt-4" aria-label="Pagination">
              {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
                <Link
                  key={n}
                  href={pageHref(n)}
                  aria-current={n === filters.page ? "page" : undefined}
                  className={n === filters.page ? "btn-primary" : "btn-ghost"}
                >
                  {n}
                </Link>
              ))}
            </nav>
          )}
        </div>
      </div>
    </div>
  );
}
