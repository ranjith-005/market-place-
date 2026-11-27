import { BRAND } from "@/lib/brand";
import { getCategories, searchProviders } from "@/lib/queries";
import { getUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const initials = (s: string) => s.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
const ARROW =
  '<svg class="m-arrow" viewBox="0 0 12 12" aria-hidden="true"><path class="m-arrow__stem" d="M1 6h8"/><path class="m-arrow__head" d="M4.5 2.5 8 6l-3.5 3.5"/></svg>';
const CHEV =
  '<svg class="chev" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5l3 3 3-3" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const CHECK = '<span class="ui-check__box"><svg viewBox="0 0 16 16"><path d="m4.5 8.2 2.3 2.3 4.7-5"/></svg></span>';

const PAGE_CSS = `
#directory .app.ui { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); margin-top: var(--s-7); background: var(--u-bg); border: 1px solid var(--u-border); border-radius: var(--u-r); box-shadow: var(--u-shadow); }
.app > .app__pane { position: relative; min-width: 0; min-height: 0; overflow: hidden; }
.app > .app__pane + .app__pane { border-left: 1px solid var(--u-line); }
.app > .app__pane > .ui-panel { width: 100%; border: 0; border-radius: 0; box-shadow: none; }
.app > .app__pane::after { content: ""; position: absolute; inset: auto 0 0 0; height: 64px; background: linear-gradient(transparent, var(--u-bg)); pointer-events: none; }
@media (min-width: 1024px) and (max-width: 1279px) { #directory .app.ui { grid-template-columns: minmax(0, 4fr) minmax(0, 8fr); } }
@media (max-width: 1023px) {
  #directory .app.ui { grid-template-columns: minmax(0, 1fr); grid-template-rows: auto minmax(0, 1fr); }
  .app > .app__pane--list { max-height: 252px; }
  .app > .app__pane--list::after { display: none; }
  .app .ui-win__side { display: none; }
  .app .ui-win__body { grid-template-columns: minmax(0, 1fr); }
  .app > .app__pane + .app__pane { border-left: 0; border-top: 1px solid var(--u-line); }
}
@media (max-width: 639px) {
  #directory .app.ui { grid-template-rows: minmax(0, 1fr); }
  .app > .app__pane--list { display: none; }
  .app > .app__pane + .app__pane { border-top: 0; }
}
/* the open firm: Vettd's own profile pane, drawn with the kit's ui tokens */
.vp { padding: 20px 24px; display: grid; gap: 16px; align-content: start; font: 400 14px/1.45 var(--font-text); color: var(--u-ink); }
.vp__top { display: flex; align-items: center; gap: 12px; }
.vp__logo { width: 44px; height: 44px; border-radius: 10px; display: grid; place-items: center; background: var(--p-ink); color: var(--p-bg); font: 500 20px/1 var(--font-display); }
.vp__name { font: 500 18px/1.2 var(--font-display); margin: 0; }
.vp__meta { color: var(--u-muted); font-size: 13px; }
.vp__chip { margin-left: auto; font-size: 13px; font-weight: 500; padding: 3px 10px; border-radius: 99px; background: var(--p-surface); }
.vp__facts { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; border-block: 1px solid var(--u-line); padding-block: 12px; }
.vp__facts b { display: block; font-weight: 500; font-variant-numeric: tabular-nums; }
.vp__facts span { color: var(--u-muted); font-size: 13px; }
.vp__focus { display: flex; height: 8px; border-radius: 99px; overflow: hidden; gap: 2px; }
.vp__focus i { display: block; background: var(--p-ink); } .vp__focus i + i { opacity: .55; } .vp__focus i + i + i { opacity: .3; }
.vp__rev { border: 1px solid var(--u-line); border-radius: 10px; padding: 12px 14px; display: grid; gap: 6px; }
.vp__rev b { font-weight: 500; } .vp__rev p { margin: 0; color: var(--u-muted); }
.vp__score { font-variant-numeric: tabular-nums; font-weight: 500; }
@media (max-width: 639px) { .vp__facts { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
#buyers .panel { --p-h: 300px; }
html .nav { background: #17313b; color: #ffffff; border-color: transparent; }
html .nav .nav__logo, html .nav__item > .nav__link, html .nav__actions > .nav__link, html .nav__toggle { color: #ffffff; }
html .nav__item > .nav__link:hover, html .nav__actions > .nav__link:hover { color: rgb(255 255 255 / .8); }
html .nav__menu, html .nav__menu a { color: var(--p-ink); }
html .hero--centred .hero__window, html #buyers .panel { background: radial-gradient(70% 90% at 50% 0%, rgb(27 106 137 / .10), transparent 70%), #ffffff; }
html .hero--centred .hero__lead, #buyers .card { --c-text: var(--ink); color: var(--ink); }
.vp__top > div, .vp > * { min-width: 0; }
.vp p, .vp span, .vp b { overflow-wrap: anywhere; white-space: normal; }
#buyers .card > p { color: var(--ink); }
.close--word .close__word { padding-top: .12em; line-height: 1.08; }
@media (max-width: 639px) { #questions .q-desk, #questions .q-phone-hide, #questions .q-checks li:nth-child(n+3), .vp__quote { display: none; } #questions .q-checks { margin-top: var(--s-4) !important; } .vp { padding: 16px; } .vp__chip { display: none; } .vp__name, .vp__meta { overflow-wrap: anywhere; } }
@media (max-width: 639px) { #buyers .panel { --p-h: 200px; } }
.formula { display: grid; gap: 0; margin-top: var(--s-7); }
.formula .rows__name { font: var(--display-weight) var(--t-h3)/1.2 var(--font-display); letter-spacing: var(--display-tracking); }
`;

export default async function Home() {
  const { supabase, user } = await getUser();
  const { data: myFirm } = user ? await supabase.from("providers").select("id").eq("owner_id", user.id).maybeSingle() : { data: null };
  // Signed-in visitors go to their dashboard instead of "Sign in"; firm owners don't see "List your firm".
  const account = user ? `<a class="nav__link" href="${myFirm ? "/dashboard" : "/dashboard/buyer"}">Dashboard</a>` : `<a class="nav__link" href="/login">Sign in</a>`;
  const secondary = myFirm ? `<a class="btn btn--secondary" href="/get-a-quote">Post a project</a>` : `<a class="btn btn--secondary" href="/list-your-firm">List your firm</a>`;
  const [cats, ranked, { data: queue }, { count: firmCount }] = await Promise.all([
    getCategories(),
    searchProviders({ sort: "rank" }),
    supabase
      .from("reviews")
      .select("reviewer_name, reviewer_company, overall, created_at, providers(name)")
      .eq("status", "published")
      .order("created_at", { ascending: false })
      .limit(4),
    supabase.from("providers").select("id", { count: "exact", head: true }).eq("published", true),
  ]);
  const groups = cats.filter((c) => c.parent_id === null);
  const services = cats.filter((c) => c.parent_id !== null);
  const firms = firmCount ?? ranked.total;
  // an empty directory (fresh database) still renders: the preview falls back to a labelled sample firm
  const SAMPLE = {
    id: "", slug: "", name: "Sample firm", tagline: "Listings appear here once firms join", hq_city: "Your city", hq_country: "Anywhere",
    hourly_rate: "50-99", min_project: 5000, team_size: "10-49", verified_tier: "none",
    stats: { review_count: 0, verified_count: 0, avg_rating: 0, rank_score: 0 }, services: [],
  } as unknown as (typeof ranked.items)[number];
  const top = ranked.items.length ? ranked.items.slice(0, 9) : [SAMPLE];
  const open = top[0];
  const { data: openReview } = open.id
    ? await supabase
        .from("reviews")
        .select("project_title, reviewer_title, reviewer_company, overall, outcome, verified")
        .eq("provider_id", open.id)
        .eq("status", "published")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle()
    : { data: null };

  type Q = { reviewer_name: string; reviewer_company: string; overall: number; providers: { name: string } | null };
  const queueRows = ((queue ?? []) as unknown as Q[])
    .map(
      (r, i) =>
        `<li class="ui-win__row" data-row><span class="ui-avatar" data-tone="${(i % 5) + 1}">${esc(initials(r.reviewer_company))}</span><span class="ui-win__who">${esc(r.reviewer_company)}</span><span class="ui-win__sub">Review of ${esc(r.providers?.name)} · ${Number(r.overall).toFixed(1)}</span><span class="ui-win__st${i > 2 ? " is-done" : ""}" data-st>${i > 2 ? "Published" : "Pending"}</span><span class="ui-win__age">${[2, 7, 12, 19][i]}m</span></li>`,
    )
    .join("");

  const firmRows = top
    .map(
      (p, i) =>
        `<li class="ui-win__row${i === 0 ? " is-sel" : ""}"><span class="ui-avatar" data-tone="${(i % 5) + 1}">${esc(initials(p.name))}</span><span class="ui-win__who">${esc(p.name)}</span><span class="ui-win__sub">${esc(p.services?.[0]?.name)} · $${esc(p.hourly_rate)}/hr · ${esc(p.hq_city)}</span><span class="ui-win__st${p.verified_tier !== "none" ? " is-done" : ""}">${Number(p.stats.avg_rating).toFixed(1)}</span><span class="ui-win__age">${p.stats.review_count}</span></li>`,
    )
    .join("");

  const side = (items: [string, number | string][]) =>
    items.map(([l, n], i) => `<span class="ui-win__nav${i === 0 ? " is-on" : ""}">${esc(l)}<em>${n}</em></span>`).join("");

  const menuCols = groups
    .slice(0, 3)
    .map(
      (g) =>
        `<div class="menu-col span-3"><p class="t-label">${esc(g.name)}</p>${services
          .filter((s) => s.parent_id === g.id)
          .slice(0, 3)
          .map((s) => `<a href="/directory/${esc(s.slug)}">${esc(s.name)}<span>Firms ranked by reviews</span></a>`)
          .join("")}</div>`,
    )
    .join("");

  const focus = (open.services ?? []).map((s) => `<i style="width:${s.focus_pct}%"></i>`).join("");

  const html = `
<!-- type: software
     deal: hero centred, nav mega, close word, footer columns, rhythm space, buttons tonal, mark wordmark, ground sage, effect none
     moments: line-carries-colour on #ranking -->
<header class="nav">
  <div class="wrap nav__bar">
    <a class="skip-link" href="#top">Skip to content</a>
    <a class="nav__logo" href="#top">${esc(BRAND.name)}</a>
    <nav class="nav__links" aria-label="Main">
      <div class="nav__item"><a class="nav__link" href="#directory">Directory</a></div>
      <div class="nav__item">
        <a class="nav__link" href="#buyers">Services ${CHEV}</a>
        <div class="nav__menu"><div class="wrap grid">
          ${menuCols}
          <a class="menu-card span-3" href="/list-your-firm">
            <div class="panel"><div class="stage stage--fade-br"><div class="at-corner" style="--ax:24px;--ay:24px">
              <div class="ui ui-panel ui-checks" data-ui="checklist"><div class="ui-checks__head"><div class="ui-title">New listing</div><span class="ui-spacer"></span><div class="ui-meta" data-checks-count>2 of 3</div></div><div class="ui-checks__bar"><i data-checks-bar style="--k:0.66"></i></div><ul class="ui-checks__list"><li class="ui-check is-done">${CHECK}<span class="ui-check__label">Firm name and service</span></li><li class="ui-check is-done">${CHECK}<span class="ui-check__label">Rates and team size</span></li><li class="ui-check">${CHECK}<span class="ui-check__label">Invite three clients</span></li></ul></div>
            </div></div></div>
            <span class="t-card">List your firm</span>
            <span class="t-small muted">Free, live the same day</span>
          </a>
        </div></div>
      </div>
      <div class="nav__item"><a class="nav__link" href="#ranking">Ranking</a></div>
      <div class="nav__item"><a class="nav__link" href="/how-it-works">How it works</a></div>
      <div class="nav__item"><a class="nav__link" href="/get-a-quote">Post a project</a></div>
    </nav>
    <div class="nav__actions">
      ${account}
      <a class="btn btn--primary" href="/directory">Find a firm</a>
    </div>
    <button class="nav__toggle" type="button" aria-expanded="false" aria-label="Menu"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 5h14M2 13h14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>
  </div>
</header>

<main id="top">
  <section class="hero hero--centred" data-enter aria-labelledby="hero-h">
    <div class="wrap"><div class="hero-text">
      <div class="hero__c">
        <a class="pill" href="#ranking"><span>The ranking formula is public</span><span class="muted">See the three parts</span></a>
        <h1 id="hero-h">B2B service firms, ranked by reviews</h1>
        <p class="hero__lead">Compare ${firms} development, marketing, design and IT firms. A person reads every client review before it counts toward a firm's rank.</p>
        <div class="btn-row"><a class="btn btn--primary" href="/directory">Find a firm${ARROW}</a>${secondary}</div>
      </div>
      <div class="hero__window" role="img" aria-label="The ${esc(BRAND.name)} review queue: new client reviews wait as Pending, are checked by a person, then published">
        <div class="ly-piece" aria-hidden="true">
          <div class="ui ui-panel ui-win" data-ui="window" data-open="Pending" data-work="Checking" data-done="Published" data-ui-loop>
            <div class="ui-win__bar"><span class="ui-dots"><i></i><i></i><i></i></span><span class="ui-win__crumb">${esc(BRAND.name)} <i>/</i> <b>Review queue</b></span><span class="ui-spacer"></span><span class="ui-win__search"><svg class="ui-icon" viewBox="0 0 16 16"><circle cx="7" cy="7" r="4.5"/><path d="m10.5 10.5 3 3"/></svg><span class="ui-win__ph">Search</span><span class="ui-kbd">/</span></span></div>
            <div class="ui-win__body">
              <nav class="ui-win__side">${side([["Pending", 4], ["Checking", 1], ["Published", 134]])}<span class="ui-win__label">Checks</span><span class="ui-win__nav"><span class="ui-win__hash">#</span>Client confirmed</span><span class="ui-win__nav"><span class="ui-win__hash">#</span>One per company</span></nav>
              <div class="ui-win__main"><div class="ui-win__cols"><span>Client</span><span>Review</span><span>Status</span><span>Age</span></div><ul class="ui-win__rows">${queueRows}</ul></div>
            </div>
          </div>
        </div>
      </div>
    </div></div>
  </section>

  <section class="section" id="directory" aria-labelledby="directory-h">
    <div class="wrap">
      <div class="grid">
        <div class="span-5"><h2 id="directory-h">Every firm, its reviews and its rates in one place</h2></div>
        <div class="span-6 start-7"><p class="t-lead">Pick a service, set your budget and team size, and open a firm to read its checked reviews, service mix and minimum project. <a class="link" href="/directory">See the directory</a></p></div>
      </div>
      <div class="ui app fill" role="img" aria-label="The directory: ${esc(top.length)} ranked firms beside the open profile of ${esc(open.name)}" data-ui-pause-host>
        <div class="app__pane app__pane--list">
          <div class="ui ui-panel ui-win" data-ui="window">
            <div class="ui-win__bar"><span class="ui-dots"><i></i><i></i><i></i></span><span class="ui-win__crumb">Directory <i>/</i> <b>All services</b></span><span class="ui-spacer"></span></div>
            <div class="ui-win__body">
              <nav class="ui-win__side">${side(groups.slice(0, 6).map((g) => [g.name.split(" ")[0], services.filter((s) => s.parent_id === g.id).length]))}</nav>
              <div class="ui-win__main"><div class="ui-win__cols"><span>Firm</span><span>Service</span><span>Rating</span><span>Reviews</span></div><ul class="ui-win__rows">${firmRows}</ul></div>
            </div>
          </div>
        </div>
        <div class="app__pane app__pane--open">
          <div class="ui ui-panel vp">
            <div class="vp__top"><span class="vp__logo">${esc(open.name[0])}</span><div><p class="vp__name">${esc(open.name)}</p><span class="vp__meta">${esc(open.hq_city)}, ${esc(open.hq_country)} · ${esc(open.tagline)}</span></div><span class="vp__chip">Score ${esc(open.stats.rank_score)}</span></div>
            <div class="vp__facts"><div><b>${Number(open.stats.avg_rating).toFixed(1)} of 5</b><span>${open.stats.review_count} reviews</span></div><div><b>$${esc(open.hourly_rate)}/hr</b><span>Rate</span></div><div><b>${esc(open.team_size)}</b><span>Team</span></div><div><b>$${(open.min_project ?? 0).toLocaleString("en-US")}</b><span>Min. project</span></div></div>
            <div><div class="vp__focus">${focus}</div><span class="vp__meta">${(open.services ?? []).map((s) => `${s.focus_pct}% ${esc(s.name)}`).join(" · ")}</span></div>
            ${openReview ? `<div class="vp__rev"><b>${esc(openReview.project_title)}</b><span class="vp__meta">${esc(openReview.reviewer_title)}, ${esc(openReview.reviewer_company)} · <span class="vp__score">${Number(openReview.overall).toFixed(1)}</span>${openReview.verified ? " · client confirmed" : ""}</span><p>${esc(openReview.outcome)}</p></div>` : ""}
            <div class="ui-checks vp__quote"><div class="ui-title">Request a quote</div><p class="vp__meta">Budget, start date and your brief go straight to ${esc(open.name)}.</p></div>
          </div>
        </div>
      </div>
    </div>
  </section>

  <section class="section ground-inverse" id="ranking" aria-labelledby="ranking-h" data-moment="line-carries-colour" data-moment-opts='{"from": "base"}'>
    <div class="wrap">
      <div class="grid">
        <div class="span-5"><h2 id="ranking-h">How the Vettd score ranks each firm</h2></div>
        <div class="span-6 start-7"><p class="t-lead">Each firm scores out of 100 from its published reviews. Sponsored firms appear in a labelled strip, and paying never changes a score.</p></div>
      </div>
      <ul class="rows formula">
        <li><span class="rows__name">Rating, 50 points</span><p>The average review, mixed with five 4.0 reviews, so one 5-star review cannot beat twenty at 4.8.</p><span class="rows__value">50</span></li>
        <li><span class="rows__name">Checked reviews, 30 points</span><p>Grows with the count of reviews whose client we confirmed. Full marks at 50 of them.</p><span class="rows__value">30</span></li>
        <li><span class="rows__name">Recent work, 20 points</span><p>The share of a firm's reviews written in the last 24 months.</p><span class="rows__value">20</span></li>
        <li><span class="rows__name">Service focus, a small bonus</span><p>On a service page, 0.05 points for each percent of a firm's work in that service.</p><span class="rows__value">+5</span></li>
      </ul>
      <p style="margin-top: var(--s-6)"><a class="link" href="/methodology">Read the full methodology</a></p>
    </div>
  </section>

  <section class="section g2" id="buyers" aria-labelledby="buyers-h">
    <div class="wrap">
      <div class="group">
        <div class="section-head"><h2 id="buyers-h">Shortlist firms in an afternoon. <span class="muted">Searching and quotes are free.</span></h2></div>
        <div class="grid">
          <article class="card card--row card--open span-6">
            <h3>Searches ${services.length} services</h3>
            <p>Type a service or a firm's name and the matches show as you type, grouped by service.</p>
            <div class="panel"><div class="stage stage--fade-b"><div class="at-rise fit to-edge" style="--fit-max:400px;--ax:max(24px, 50% - 200px);--ay:56px;--ay-sm:56px" data-ui-loop>
              <div class="ui ui-panel ui-search" data-ui="search">
                <div class="ui-search__field"><svg class="ui-icon" viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="4.5"/><path d="m10.5 10.5 3 3"/></svg><span class="ui-search__q"><span data-search-q>seo bengaluru</span><i class="ui-search__caret"></i></span><kbd class="ui-search__kbd">/</kbd></div>
                <div class="ui-search__group">Services</div>
                <ul class="ui-search__list" data-search-list>
                  <li class="ui-search__row is-sel"><span class="ui-search__ico"><svg class="ui-icon" viewBox="0 0 16 16"><circle cx="7" cy="7" r="4.5"/><path d="m10.5 10.5 3 3"/></svg></span><span class="ui-search__t"><b>SEO</b> firms</span><span class="ui-search__m">Service</span></li>
                  <li class="ui-search__row"><span class="ui-search__ico"><svg class="ui-icon" viewBox="0 0 16 16"><path d="M8 14s5-4.2 5-8A5 5 0 0 0 3 6c0 3.8 5 8 5 8z"/></svg></span><span class="ui-search__t">Firms in <b>Bengaluru</b></span><span class="ui-search__m">Location</span></li>
                  <li class="ui-search__row"><span class="ui-search__ico"><svg class="ui-icon" viewBox="0 0 16 16"><path d="M4 2.5h5l3 3v8H4z"/><path d="M9 2.5v3h3"/></svg></span><span class="ui-search__t">Digital marketing, <b>SEO</b> focus</span><span class="ui-search__m">Service</span></li>
                </ul>
                <div class="ui-search__foot"><span><kbd>&uarr;</kbd><kbd>&darr;</kbd> to move</span><span><kbd>Enter</kbd> to open</span></div>
              </div>
            </div></div></div>
          </article>
          <article class="card card--row card--open span-6">
            <h3>Filters by budget and team</h3>
            <p>Set an hourly rate, a minimum project and a team size. The filters stay in the link you share.</p>
            <div class="panel"><div class="stage stage--fade-b"><div class="at-right to-edge" style="--ax:32px;--ay:56px">
              <div class="ui ui-panel ui-toggles" data-ui="toggles">
                <div class="ui-head"><div class="ui-title">Filters</div><span class="ui-spacer"></span><div class="ui-meta" data-tg-count>3 of 4 on</div></div>
                <ul class="ui-toggles__list">
                  <li class="ui-tg"><span class="ui-tg__text"><span class="ui-tg__label">$50 to $99 an hour</span><span class="ui-tg__sub">Hourly rate</span></span><button class="ui-switch is-on" type="button" role="switch" aria-checked="true" aria-label="Rate 50 to 99 dollars"><i></i></button></li>
                  <li class="ui-tg"><span class="ui-tg__text"><span class="ui-tg__label">Projects from $10,000</span><span class="ui-tg__sub">Minimum project</span></span><button class="ui-switch is-on" type="button" role="switch" aria-checked="true" aria-label="Projects from 10,000 dollars"><i></i></button></li>
                  <li class="ui-tg"><span class="ui-tg__text"><span class="ui-tg__label">10 to 49 people</span><span class="ui-tg__sub">Team size</span></span><button class="ui-switch" type="button" role="switch" aria-checked="false" aria-label="Team of 10 to 49"><i></i></button></li>
                  <li class="ui-tg"><span class="ui-tg__text"><span class="ui-tg__label">Verified firms only</span><span class="ui-tg__sub">Business check passed</span></span><button class="ui-switch is-on" type="button" role="switch" aria-checked="true" aria-label="Verified firms only"><i></i></button></li>
                </ul>
              </div>
            </div></div></div>
          </article>
        </div>
      </div>
      <div class="grid">
        <article class="card card--row card--open span-6">
          <h3>Sends one brief to three firms</h3>
          <p>Write your brief once and send it to up to three firms. No account needed.</p>
          <div class="panel"><div class="stage stage--fade-b"><div class="at-rise fit" style="--fit-max:380px;--ax:32px;--ay:calc(100% - 180px);--ay-sm:calc(100% - 180px)">
            <div class="ui ui-notify" data-ui="notify"><ul class="ui-notify__list" data-notify-list>
              <li class="ui-note"><span class="ui-avatar ui-note__av" data-tone="1">${esc(initials(top[0].name))}</span><span class="ui-note__text"><span class="ui-note__title">Brief sent to ${esc(top[0].name)}<time>now</time></span><span class="ui-note__body">$10k to $50k, start within a month</span></span></li>
              <li class="ui-note"><span class="ui-avatar ui-note__av" data-tone="3">${esc(initials(top[1].name))}</span><span class="ui-note__text"><span class="ui-note__title">Brief sent to ${esc(top[1].name)}<time>now</time></span><span class="ui-note__body">The same brief, word for word</span></span></li>
              <li class="ui-note"><span class="ui-avatar ui-note__av" data-tone="4">${esc(initials(top[2].name))}</span><span class="ui-note__text"><span class="ui-note__title">Brief sent to ${esc(top[2].name)}<time>now</time></span><span class="ui-note__body">Replies come to your email</span></span></li>
            </ul></div>
          </div></div></div>
        </article>
        <article class="card card--row card--open span-6">
          <h3>Reads every review first</h3>
          <p>A person checks each review before it goes live. Firms can reply in public but cannot remove one.</p>
          <div class="panel"><div class="stage stage--fade-b"><div class="at-rise fit" style="--fit-max:340px;--ax:max(24px, 50% - 170px);--ay:40px;--ay-sm:40px">
            <div class="ui ui-panel ui-checks" data-ui="checklist">
              <div class="ui-checks__head"><div class="ui-title">Review checks</div><span class="ui-spacer"></span><div class="ui-meta" data-checks-count>2 of 4</div></div>
              <div class="ui-checks__bar"><i data-checks-bar style="--k:0.5"></i></div>
              <ul class="ui-checks__list">
                <li class="ui-check is-done">${CHECK}<span class="ui-check__label">Reviewer signed in</span></li>
                <li class="ui-check is-done">${CHECK}<span class="ui-check__label">First review from this company</span></li>
                <li class="ui-check">${CHECK}<span class="ui-check__label">Not written by the firm</span></li>
                <li class="ui-check">${CHECK}<span class="ui-check__label">Client confirmed the project</span></li>
              </ul>
            </div>
          </div></div></div>
        </article>
      </div>
    </div>
  </section>

  <section class="section" id="questions" aria-labelledby="questions-h">
    <div class="wrap">
      <div class="grid grid--top">
        <div class="span-5 stack-4"><h2 id="questions-h">Questions</h2><p class="q-phone-hide">What buyers and firms ask before they start.</p><a class="link q-phone-hide" href="/methodology">Read how ranking works</a>
          <div class="ui ui-panel ui-checks q-checks" data-ui="checklist" style="margin-top: var(--s-6); max-width: 340px">
            <div class="ui-checks__head"><div class="ui-title">Before you hire</div><span class="ui-spacer"></span><div class="ui-meta" data-checks-count>1 of 4</div></div>
            <div class="ui-checks__bar"><i data-checks-bar style="--k:0.25"></i></div>
            <ul class="ui-checks__list">
              <li class="ui-check is-done">${CHECK}<span class="ui-check__label">Read three checked reviews</span></li>
              <li class="ui-check">${CHECK}<span class="ui-check__label">Compare rates and minimums</span></li>
              <li class="ui-check">${CHECK}<span class="ui-check__label">Send one brief to three firms</span></li>
              <li class="ui-check">${CHECK}<span class="ui-check__label">Agree terms with the firm</span></li>
            </ul>
          </div></div>
        <div class="faq span-6 start-7">
          <div class="faq__item"><h3>Does it cost anything to find a firm?</h3><p>No. Searching, comparing and sending quote requests are free, and quotes need no account.</p></div>
          <div class="faq__item"><h3>Can a firm pay to rank higher?</h3><p>No. Firms can buy a labelled sponsored slot above the list, but the ranked order comes from the formula alone.</p></div>
          <div class="faq__item"><h3>Who can write a review?</h3><p>A client who worked with the firm in the last two years. Each company reviews a firm once.</p></div>
          <div class="faq__item"><h3>Does Vettd handle the contract or payment?</h3><p>No. You agree terms and pay the firm directly. We list firms and check their reviews.</p></div>
          <div class="faq__item q-desk"><h3>Can a firm remove a bad review?</h3><p>No. A firm can post one public reply under a review, but only our team can unpublish one.</p></div>
          <div class="faq__item q-desk"><h3>How do I list my firm?</h3><p>Create an account and fill in your services, rates and team size. Listing is free.</p></div>
        </div>
      </div>
    </div>
  </section>
</main>

<footer class="footer closing" id="contact" aria-labelledby="close-h">
  <div class="wrap">
    <div class="closing__cta close--word">
      <div class="section-head--split">
        <div><h2 id="close-h">Find a firm for your next project</h2><p class="t-lead">${firms} firms across ${services.length} services, ranked by checked reviews.</p></div>
        <a class="btn btn--primary" href="/directory">Find a firm${ARROW}</a>
      </div>
      <p class="close__word" aria-hidden="true">${esc(BRAND.name)}</p>
    </div>
    <div class="closing__links">
      <div class="grid">
        <div class="span-4 stack-4"><a class="nav__logo" href="#top">${esc(BRAND.name)}</a><p class="footer__lede">A directory of B2B firms, ranked by checked reviews.</p></div>
        <div class="span-2 footer__col"><h3>Directory</h3><ul><li><a href="/directory">All firms</a></li><li><a href="/compare">Compare</a></li></ul></div>
        <div class="span-2 footer__col"><h3>Services</h3><ul>${groups.slice(0, 3).map((g) => `<li><a href="/directory/${esc(g.slug)}">${esc(g.name)}</a></li>`).join("")}</ul></div>
        <div class="span-2 footer__col"><h3>Ranking</h3><ul><li><a href="#ranking">The formula</a></li><li><a href="/methodology">Methodology</a></li></ul></div>
        <div class="span-2 footer__col"><h3>Questions</h3><ul><li><a href="/how-it-works">How it works</a></li><li><a href="#questions">Buyers and firms</a></li><li><a href="/list-your-firm">List your firm</a></li></ul></div>
      </div>
      <div class="footer__legal"><span>&copy; 2026 ${esc(BRAND.name)} &nbsp; Listings and reviews on this build are demo data.</span><div class="socials"></div></div>
    </div>
  </div>
</footer>`;

  const inner = (open: string, close: string) => html.slice(html.indexOf(open) + open.length, html.lastIndexOf(close));
  return (
    <>
      <style href="vettd-home" precedence="default">{PAGE_CSS}</style>
      <header className="nav" dangerouslySetInnerHTML={{ __html: inner('<header class="nav">', "</header>") }} />
      <main id="top" dangerouslySetInnerHTML={{ __html: inner('<main id="top">', "</main>") }} />
      <footer
        className="footer closing"
        id="contact"
        aria-labelledby="close-h"
        dangerouslySetInnerHTML={{ __html: inner('<footer class="footer closing" id="contact" aria-labelledby="close-h">', "</footer>") }}
      />
    </>
  );
}
