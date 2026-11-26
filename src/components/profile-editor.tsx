"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { saveProfileSection, type Section } from "@/app/actions-profile";

type Cat = { id: number; parent_id: number | null; name: string };
type Loc = { country: string; city: string; street: string; phone: string; employees: string };
type Part = { key: string; name: string; group?: string; pct: number };
export type ProfileData = {
  slug: string; published: boolean;
  name: string; website: string; sales_email: string; scheduling_link: string; phone: string; founded: string; team_size: string;
  tagline: string; video_url: string; languages: string[]; description: string; story: string;
  min_project: string; hourly_rate: string; ideal_budgets: string[]; ideal_sizes: string[]; ideal_employees: string[];
  ideal_locations: string; ideal_industries: string; ideal_notes: string;
  timezone: string; locations: Loc[]; linkedin_url: string; facebook_url: string; x_url: string;
  ga_id: string; custom_urls: { label: string; url: string }[];
  services: { category_id: number; pct: number }[]; industries: { name: string; pct: number }[]; client_split: { name: string; pct: number }[];
  diversity: string[]; diversity_na: boolean;
};

const SECTIONS: { key: Section; label: string }[] = [
  { key: "company", label: "Company information" },
  { key: "team", label: "About the team" },
  { key: "clients_ideal", label: "Project and client" },
  { key: "locations", label: "Locations" },
  { key: "social", label: "Social media" },
  { key: "tracking", label: "Custom links and tracking" },
  { key: "services", label: "Service lines" },
  { key: "industries", label: "Industries" },
  { key: "clients", label: "Clients" },
  { key: "diversity", label: "Diversity recognition" },
];
const TEAM = ["2-9", "10-49", "50-249", "250-999", "1000+"];
const RATES = ["<25", "25-49", "50-99", "100-149", "150-199", "200+"];
const MIN_PROJECT = [1000, 5000, 10000, 25000, 50000, 75000, 100000, 250000];
const YEARS = Array.from({ length: 2026 - 1950 + 1 }, (_, i) => 2026 - i);
const LANGS = ["English", "Hindi", "Malayalam", "Tamil", "Kannada", "Telugu", "Spanish", "Portuguese", "French", "German", "Arabic", "Mandarin", "Japanese", "Polish", "Ukrainian", "Russian", "Italian", "Dutch"];
const BUDGETS = ["Under $5,000", "$5,001 - $10,000", "$10,001 - $50,000", "$50,001 - $100,000", "$100,001 - $250,000", "Over $250,000"];
const SIZES = ["Small business (under $10M)", "Midmarket ($10M - $1B)", "Enterprise (over $1B)"];
const EMPLOYEES = ["1-10", "11-50", "51-200", "201-500", "501-1,000", "1,001-5,000", "5,001-10,000", "10,001+"];
const ZONES = ["UTC-8 Pacific", "UTC-5 Eastern", "UTC+0 London", "UTC+1 Central Europe", "UTC+2 Eastern Europe", "UTC+4 Gulf", "UTC+5:30 India", "UTC+8 Singapore", "UTC+10 Sydney", "Overlaps US and Europe"];
const INDUSTRIES = ["Advertising & marketing", "Arts, entertainment & music", "Automotive", "Business services", "Consumer products", "Education", "Energy & natural resources", "Financial services", "Gambling", "Government", "Healthcare & medical", "Hospitality & leisure", "Information technology", "Legal", "Manufacturing", "Media", "Non-profit", "Real estate", "Retail", "Supply chain, logistics & transport", "Telecommunications", "Agriculture", "Aerospace", "eCommerce", "Sports", "Travel", "Other industries"];
const DIVERSITY = [
  { key: "minority", t: "Minority-owned", points: ["At least 51% owned by members of a minority group.", "Without an existing third-party certificate we confirm ownership on a short video call.", "We may ask for further proof of identity."] },
  { key: "lgbtq", t: "LGBTQ+-owned", points: ["At least 51% owned by LGBTQ+ people.", "Run independently of any non-LGBTQ+ business.", "Without an existing certificate we confirm ownership on a short video call."] },
  { key: "veteran", t: "Veteran-owned", points: ["At least 51% owned by a military veteran.", "Without an existing certificate we confirm ownership on a short video call."] },
  { key: "women", t: "Women-owned", points: ["At least 51% owned by women.", "Without an existing certificate we confirm ownership on a short video call."] },
  { key: "disability", t: "Disability-owned", points: ["At least 51% owned by a person with a disability.", "Without an existing certificate we confirm ownership on a short video call."] },
];
const SLICE = ["#1b6a89", "#5ccb95", "#2f8f9d", "#17313b", "#7fb8cc", "#3aa676", "#0f4c63", "#9ed8bb", "#4f7f8f", "#2b5d4a"];

function Field({ id, label, optional, hint, children }: { id: string; label: string; optional?: boolean; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-sm font-medium">{label}</label>
        {optional && <span className="text-xs text-muted">Optional</span>}
      </div>
      {children}
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}

function Chips({ options, value, onChange, label }: { options: string[]; value: string[]; onChange: (v: string[]) => void; label: string }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const on = value.includes(o);
          return (
            <button key={o} type="button" aria-pressed={on} onClick={() => onChange(on ? value.filter((x) => x !== o) : [...value, o])}
              className={`press min-h-9 rounded-full border px-3 text-sm ${on ? "border-brand bg-brand/10 text-brand" : "border-line text-muted hover:text-ink"}`}
              style={{ transition: "transform 160ms var(--ease-out), color 150ms ease, background-color 150ms ease" }}>
              {on ? "✓ " : "+ "}{o}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

function Pie({ parts }: { parts: Part[] }) {
  const shown = parts.filter((p) => p.pct > 0);
  const r = 90;
  const starts = shown.map((_, i) => -Math.PI / 2 + shown.slice(0, i).reduce((a, s) => a + (s.pct / 100) * Math.PI * 2, 0));
  return (
    <svg viewBox="-100 -100 200 200" className="mx-auto w-full max-w-[280px]" role="img" aria-label="Split chart">
      <circle r={r} fill="var(--surface)" />
      {shown.map((s, i) => {
        const a = (s.pct / 100) * Math.PI * 2, from = starts[i], to = from + a, mid = from + a / 2;
        const full = s.pct >= 100;
        const d = `M0 0 L${Math.cos(from) * r} ${Math.sin(from) * r} A${r} ${r} 0 ${a > Math.PI ? 1 : 0} 1 ${Math.cos(to) * r} ${Math.sin(to) * r} Z`;
        const color = SLICE[parts.indexOf(s) % SLICE.length];
        return (
          <g key={s.key}>
            {full ? <circle r={r} fill={color} /> : <path d={d} fill={color} stroke="#fff" strokeWidth="1.5" />}
            {s.pct >= 8 && <text x={full ? 0 : Math.cos(mid) * r * 0.62} y={full ? 0 : Math.sin(mid) * r * 0.62} textAnchor="middle" dominantBaseline="central" fontSize="11" fontWeight="600" fill="#fff">{s.pct}</text>}
            <title>{`${s.name}: ${s.pct}%`}</title>
          </g>
        );
      })}
    </svg>
  );
}

// Pick items (or use a fixed list) and split 100% across them, with a pie, sliders and number inputs.
function SplitEditor({ options, parts, onChange, fixed = false, note }: { options: Part[]; parts: Part[]; onChange: (p: Part[]) => void; fixed?: boolean; note?: string }) {
  const [q, setQ] = useState("");
  const total = parts.reduce((a, p) => a + p.pct, 0);
  const picked = new Set(parts.map((p) => p.key));
  const even = (list: Part[]) => {
    const n = list.length; if (!n) return list;
    const base = Math.floor(100 / n / 5) * 5; let rest = 100 - base * n;
    return list.map((p) => { const extra = rest >= 5 ? 5 : rest; rest -= extra; return { ...p, pct: base + extra }; });
  };
  const toggle = (o: Part) => onChange(even(picked.has(o.key) ? parts.filter((p) => p.key !== o.key) : [...parts, { ...o, pct: 0 }]));
  const setPct = (key: string, pct: number) => onChange(parts.map((p) => (p.key === key ? { ...p, pct: Math.max(0, Math.min(100, pct)) } : p)));
  const groups = [...new Set(options.map((o) => o.group ?? ""))];

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <div>
        {!fixed && (
          <>
            <label htmlFor="split-q" className="text-sm font-medium">Search</label>
            <input id="split-q" className="input mt-1" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Type to filter" />
            {parts.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {parts.map((p) => <button key={p.key} type="button" onClick={() => toggle(p)} className="chip border border-brand text-brand">{p.name} ✕</button>)}
              </div>
            )}
            <div className="mt-4 max-h-[420px] space-y-3 overflow-y-auto pr-1">
              {groups.map((g) => {
                const items = options.filter((o) => (o.group ?? "") === g && o.name.toLowerCase().includes(q.toLowerCase()));
                if (!items.length) return null;
                return (
                  <div key={g}>
                    {g && <p className="mb-2 text-xs font-medium uppercase tracking-[0.14em] text-muted">{g}</p>}
                    <div className="flex flex-wrap gap-2">
                      {items.map((o) => (
                        <button key={o.key} type="button" aria-pressed={picked.has(o.key)} onClick={() => toggle(o)}
                          className={`min-h-9 rounded-full border px-3 text-sm ${picked.has(o.key) ? "border-brand bg-brand/10 text-brand" : "border-line text-muted hover:text-ink"}`}>
                          {picked.has(o.key) ? "✓ " : "+ "}{o.name}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
        {fixed && <Pie parts={parts} />}
      </div>
      <div>
        {!fixed && <Pie parts={parts} />}
        <ul className="mt-4 space-y-4">
          {parts.map((p, i) => (
            <li key={p.key}>
              <div className="flex items-center gap-2 text-sm">
                <span className="size-2.5 rounded-full" style={{ background: SLICE[i % SLICE.length] }} aria-hidden />
                <span className="flex-1">{p.name}</span>
                {note && p.pct > 0 && p.pct < 10 && <span className="text-xs text-bad">under 10%</span>}
                <input aria-label={`${p.name} percent`} type="number" min={0} max={100} step={5} value={p.pct} onChange={(e) => setPct(p.key, Number(e.target.value) || 0)} className="input min-h-9 w-20 px-2 py-1 text-right tabular-nums" />
                {!fixed && <button type="button" aria-label={`Remove ${p.name}`} onClick={() => toggle(p)} className="grid size-9 place-items-center text-muted hover:text-bad">✕</button>}
              </div>
              <input type="range" min={0} max={100} step={5} value={p.pct} aria-label={`${p.name} share`} onChange={(e) => setPct(p.key, Number(e.target.value))} className="mt-1 w-full accent-[var(--brand)]" />
            </li>
          ))}
        </ul>
        <div className="mt-4 flex items-center justify-between border-t border-line pt-4">
          <span className="font-display text-xl">Total</span>
          <span className={`font-display text-2xl tabular-nums ${total === 100 ? "text-good" : total > 100 ? "text-bad" : ""}`}>{total === 100 ? "✓ " : ""}{total}%</span>
        </div>
        {parts.length > 1 && <button type="button" onClick={() => onChange(even(parts))} className="mt-2 text-sm text-brand underline underline-offset-4">Split evenly</button>}
      </div>
    </div>
  );
}

export function ProfileEditor({ initial, categories, done, start }: { initial: ProfileData; categories: Cat[]; done: Record<Section, boolean>; start: Section }) {
  const [d, setD] = useState(initial);
  const [section, setSection] = useState<Section>(start);
  const [status, setStatus] = useState<{ ok?: string; error?: string }>({});
  const [doneMap, setDoneMap] = useState(done);
  const [pending, run] = useTransition();
  const set = <K extends keyof ProfileData>(k: K, v: ProfileData[K]) => setD((p) => ({ ...p, [k]: v }));
  const setLoc = (i: number, k: keyof Loc, v: string) => set("locations", d.locations.map((l, j) => (j === i ? { ...l, [k]: v } : l)));

  const catName = useMemo(() => new Map(categories.map((c) => [c.id, c.name])), [categories]);
  const svcOptions: Part[] = useMemo(() => categories.filter((c) => c.parent_id).map((c) => ({ key: String(c.id), name: c.name, group: catName.get(c.parent_id!) ?? "", pct: 0 })), [categories, catName]);

  const payload = (): unknown => {
    switch (section) {
      case "company": return { name: d.name, website: d.website, sales_email: d.sales_email, scheduling_link: d.scheduling_link, phone: d.phone, founded: d.founded ? Number(d.founded) : null, team_size: d.team_size, tagline: d.tagline, video_url: d.video_url, languages: d.languages, description: d.description };
      case "team": return { story: d.story };
      case "clients_ideal": return { min_project: d.min_project ? Number(d.min_project) : null, hourly_rate: d.hourly_rate, ideal_budgets: d.ideal_budgets, ideal_sizes: d.ideal_sizes, ideal_employees: d.ideal_employees, ideal_locations: d.ideal_locations, ideal_industries: d.ideal_industries, ideal_notes: d.ideal_notes };
      case "locations": return { timezone: d.timezone, locations: d.locations };
      case "social": return { linkedin_url: d.linkedin_url, facebook_url: d.facebook_url, x_url: d.x_url };
      case "tracking": return { ga_id: d.ga_id, custom_urls: d.custom_urls.filter((u) => u.label || u.url) };
      case "services": return { services: d.services };
      case "industries": return { industries: d.industries };
      case "clients": return { client_split: d.client_split };
      case "diversity": return { diversity: d.diversity, diversity_na: d.diversity_na };
    }
  };

  function save(e: React.FormEvent) {
    e.preventDefault();
    setStatus({});
    run(async () => {
      const r = await saveProfileSection(section, payload());
      if (r.error) setStatus({ error: r.error });
      else { setStatus({ ok: "Saved." }); setDoneMap((m) => ({ ...m, [section]: true })); }
    });
  }

  const go = (s: Section) => { setSection(s); setStatus({}); window.history.replaceState(null, "", `?section=${s}`); };
  const title = SECTIONS.find((s) => s.key === section)!.label;

  return (
    <div className="grid gap-6 2xl:grid-cols-[280px_minmax(0,1fr)]">
      <aside className="card h-fit p-5 2xl:sticky 2xl:top-32">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="font-display text-xl">Sections</h2>
          <Link href={`/provider/${d.slug}`} target="_blank" className="text-sm text-brand underline underline-offset-4">Preview profile ↗</Link>
        </div>
        <p className="mt-1 text-sm text-muted">The more you fill in, the easier it is for buyers to pick you.</p>
        <p className="mt-3 text-sm"><span className="font-medium tabular-nums">{Object.values(doneMap).filter(Boolean).length} of {SECTIONS.length}</span> <span className="text-muted">complete</span></p>
        <ul className="mt-3 flex flex-wrap gap-1 border-t border-line pt-3 2xl:block 2xl:space-y-0.5">
          {SECTIONS.map((s) => (
            <li key={s.key}>
              <button type="button" onClick={() => go(s.key)} aria-current={section === s.key ? "page" : undefined}
                className={`flex min-h-10 items-center gap-2 rounded-lg px-2 text-left text-sm 2xl:w-full 2xl:gap-3 ${section === s.key ? "bg-surface font-medium" : "hover:bg-surface"}`}>
                <span className={`grid size-5 shrink-0 place-items-center rounded-full text-[11px] ${doneMap[s.key] ? "bg-good text-white" : "border border-line"}`} aria-label={doneMap[s.key] ? "complete" : "not complete"}>{doneMap[s.key] ? "✓" : ""}</span>
                <span className="2xl:flex-1">{s.label}</span>
                <span className="hidden text-muted 2xl:inline" aria-hidden>›</span>
              </button>
            </li>
          ))}
        </ul>
      </aside>

      <form onSubmit={save} className="card min-w-0 p-6 sm:p-8">
        <h1 className="font-display text-3xl">{title}</h1>

        {section === "company" && (
          <div className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            <Field id="p-name" label="Company name"><input id="p-name" className="input" required value={d.name} onChange={(e) => set("name", e.target.value)} /></Field>
            <Field id="p-web" label="Company website"><input id="p-web" type="url" className="input" value={d.website} onChange={(e) => set("website", e.target.value)} placeholder="https://" /></Field>
            <Field id="p-se" label="Sales email" hint="Quote requests go here."><input id="p-se" type="email" className="input" value={d.sales_email} onChange={(e) => set("sales_email", e.target.value)} /></Field>
            <Field id="p-sl" label="Scheduling link" optional><input id="p-sl" type="url" className="input" value={d.scheduling_link} onChange={(e) => set("scheduling_link", e.target.value)} placeholder="https://" /></Field>
            <Field id="p-ph" label="Admin contact phone" optional hint="Only our team sees this."><input id="p-ph" type="tel" className="input" value={d.phone} onChange={(e) => set("phone", e.target.value)} /></Field>
            <Field id="p-fy" label="Founding year">
              <select id="p-fy" className="input" value={d.founded} onChange={(e) => set("founded", e.target.value)}><option value="">Choose a year</option>{YEARS.map((y) => <option key={y}>{y}</option>)}</select>
            </Field>
            <Field id="p-ts" label="Total employees">
              <select id="p-ts" className="input" value={d.team_size} onChange={(e) => set("team_size", e.target.value)}><option value="">Choose a size</option>{TEAM.map((t) => <option key={t}>{t}</option>)}</select>
            </Field>
            <Field id="p-tg" label="Tagline">
              <div className="relative"><input id="p-tg" className="input pr-16" maxLength={50} value={d.tagline} onChange={(e) => set("tagline", e.target.value)} /><span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs tabular-nums text-muted">{d.tagline.length} / 50</span></div>
            </Field>
            <Field id="p-vid" label="Company video link" optional hint="YouTube or Vimeo."><input id="p-vid" type="url" className="input" value={d.video_url} onChange={(e) => set("video_url", e.target.value)} placeholder="https://" /></Field>
            <div className="md:col-span-2 xl:col-span-3"><Chips label="Languages spoken (optional)" options={LANGS} value={d.languages} onChange={(v) => set("languages", v)} /></div>
            <div className="md:col-span-2 xl:col-span-3">
              <Field id="p-desc" label="Description"><textarea id="p-desc" rows={7} maxLength={2000} className="input" value={d.description} onChange={(e) => set("description", e.target.value)} /></Field>
              <p className="mt-1 text-right text-xs tabular-nums text-muted">{d.description.length} / 2000</p>
            </div>
          </div>
        )}

        {section === "team" && (
          <div className="mt-6 space-y-6">
            <div className="rounded-xl border border-line p-5">
              <div className="flex items-baseline justify-between"><h2 className="font-display text-xl">Our story</h2><span className="text-xs text-muted">Optional</span></div>
              <p className="mt-1 text-sm text-muted">What makes your team different: how you started, what you believe, how you work.</p>
              <label htmlFor="p-story" className="sr-only">Our story</label>
              <textarea id="p-story" rows={7} maxLength={500} className="input mt-3" value={d.story} onChange={(e) => set("story", e.target.value)} placeholder="Type your story here." />
              <p className="mt-1 text-right text-xs tabular-nums text-muted">{d.story.length} / 500</p>
            </div>
            <p className="text-sm text-muted">Add the people buyers will meet in <Link href="/dashboard/team" className="text-brand underline">Team members</Link>.</p>
          </div>
        )}

        {section === "clients_ideal" && (
          <div className="mt-6 space-y-6">
            <div className="rounded-xl border border-line p-5">
              <h2 className="font-display text-xl">Project size and rate</h2>
              <p className="mt-1 text-sm text-muted">Shown on your profile and used in directory filters.</p>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <Field id="p-mp" label="Minimum project size"><select id="p-mp" className="input" value={d.min_project} onChange={(e) => set("min_project", e.target.value)}><option value="">Choose an amount</option>{MIN_PROJECT.map((n) => <option key={n} value={n}>${n.toLocaleString("en-US")}+</option>)}</select></Field>
                <Field id="p-hr" label="Average hourly rate"><select id="p-hr" className="input" value={d.hourly_rate} onChange={(e) => set("hourly_rate", e.target.value)}><option value="">Choose a rate</option>{RATES.map((r) => <option key={r} value={r}>${r} / hr</option>)}</select></Field>
              </div>
            </div>
            <div className="space-y-6 rounded-xl border border-line p-5">
              <div>
                <h2 className="font-display text-xl">Ideal client</h2>
                <p className="mt-1 text-sm text-muted">Who you want to work with. We use it to match you to posted projects.</p>
              </div>
              <Chips label="Client budget" options={BUDGETS} value={d.ideal_budgets} onChange={(v) => set("ideal_budgets", v)} />
              <Chips label="Client size" options={SIZES} value={d.ideal_sizes} onChange={(v) => set("ideal_sizes", v)} />
              <Chips label="Client's number of employees" options={EMPLOYEES} value={d.ideal_employees} onChange={(v) => set("ideal_employees", v)} />
              <Field id="p-il" label="Client location" hint="Leave empty if you're open to any location."><input id="p-il" className="input" value={d.ideal_locations} onChange={(e) => set("ideal_locations", e.target.value)} placeholder="India, United States, UAE" /></Field>
              <Field id="p-ii" label="Client industry" hint="Leave empty if you're open to any industry."><input id="p-ii" className="input" value={d.ideal_industries} onChange={(e) => set("ideal_industries", e.target.value)} placeholder="Healthcare, Retail" /></Field>
              <Field id="p-in" label="Additional details" optional><textarea id="p-in" rows={3} maxLength={1000} className="input" value={d.ideal_notes} onChange={(e) => set("ideal_notes", e.target.value)} placeholder="The kind of client and project you'd most like to take on." /></Field>
            </div>
          </div>
        )}

        {section === "locations" && (
          <div className="mt-6 space-y-4">
            <Field id="p-tz" label="Time zone availability" optional>
              <select id="p-tz" className="input" value={d.timezone} onChange={(e) => set("timezone", e.target.value)}><option value="">Choose a time zone</option>{ZONES.map((z) => <option key={z}>{z}</option>)}</select>
            </Field>
            {d.locations.map((l, i) => (
              <fieldset key={i} className="rounded-xl border border-line p-5">
                <div className="mb-4 flex items-center justify-between">
                  <legend className="font-medium">{i === 0 ? "Headquarters" : `Location ${i + 1}`}</legend>
                  {i > 0 && <button type="button" className="text-sm text-muted hover:text-bad" onClick={() => set("locations", d.locations.filter((_, j) => j !== i))}>Remove</button>}
                </div>
                <div className="grid gap-4 md:grid-cols-3">
                  <Field id={`l-c${i}`} label="Country"><input id={`l-c${i}`} className="input" required value={l.country} onChange={(e) => setLoc(i, "country", e.target.value)} /></Field>
                  <Field id={`l-ci${i}`} label="City"><input id={`l-ci${i}`} className="input" required value={l.city} onChange={(e) => setLoc(i, "city", e.target.value)} /></Field>
                  <Field id={`l-s${i}`} label="Street or district" optional><input id={`l-s${i}`} className="input" value={l.street} onChange={(e) => setLoc(i, "street", e.target.value)} /></Field>
                  <Field id={`l-p${i}`} label="Phone number" optional><input id={`l-p${i}`} type="tel" className="input" value={l.phone} onChange={(e) => setLoc(i, "phone", e.target.value)} /></Field>
                  <Field id={`l-e${i}`} label="Employees at this location" optional><select id={`l-e${i}`} className="input" value={l.employees} onChange={(e) => setLoc(i, "employees", e.target.value)}><option value="">Choose a size</option>{["1", ...TEAM].map((t) => <option key={t}>{t}</option>)}</select></Field>
                </div>
              </fieldset>
            ))}
            {d.locations.length < 10 && <button type="button" className="btn-ghost w-full" onClick={() => set("locations", [...d.locations, { country: "", city: "", street: "", phone: "", employees: "" }])}>+ Add another location</button>}
          </div>
        )}

        {section === "social" && (
          <div className="mt-6 grid gap-5 md:grid-cols-3">
            <Field id="s-li" label="LinkedIn page" optional><input id="s-li" type="url" className="input" value={d.linkedin_url} onChange={(e) => set("linkedin_url", e.target.value)} placeholder="https://www.linkedin.com/company/…" /></Field>
            <Field id="s-fb" label="Facebook page" optional><input id="s-fb" type="url" className="input" value={d.facebook_url} onChange={(e) => set("facebook_url", e.target.value)} placeholder="https://www.facebook.com/…" /></Field>
            <Field id="s-x" label="X profile" optional><input id="s-x" type="url" className="input" value={d.x_url} onChange={(e) => set("x_url", e.target.value)} placeholder="https://x.com/…" /></Field>
          </div>
        )}

        {section === "tracking" && (
          <div className="mt-6 space-y-6">
            <p className="text-sm text-muted">Send buyers from your profile to the right page on your site, with UTM tags so you can see in your analytics which visits came from Vettd.</p>
            <div className="max-w-md"><Field id="t-ga" label="Google Analytics 4 measurement ID" optional><input id="t-ga" className="input" value={d.ga_id} onChange={(e) => set("ga_id", e.target.value)} placeholder="G-XXXXXXXXXX" /></Field></div>
            <div>
              <p className="text-sm font-medium">Custom profile links</p>
              <div className="mt-2 space-y-2">
                {d.custom_urls.map((u, i) => (
                  <div key={i} className="grid gap-2 sm:grid-cols-[1fr_2fr_auto]">
                    <input aria-label="Link label" className="input" value={u.label} placeholder="Case studies" onChange={(e) => set("custom_urls", d.custom_urls.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} />
                    <input aria-label="Link URL" type="url" className="input" value={u.url} placeholder="https://example.com/work?utm_source=vettd" onChange={(e) => set("custom_urls", d.custom_urls.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)))} />
                    <button type="button" className="btn-ghost" onClick={() => set("custom_urls", d.custom_urls.filter((_, j) => j !== i))}>Remove</button>
                  </div>
                ))}
              </div>
              {d.custom_urls.length < 10 && <button type="button" className="btn-ghost mt-3" onClick={() => set("custom_urls", [...d.custom_urls, { label: "", url: "" }])}>+ Add a link</button>}
            </div>
          </div>
        )}

        {section === "services" && (
          <div className="mt-2">
            <p className="mb-6 text-sm text-muted">Split your work across the services you offer. The total must be 100%. A service needs 10% or more for your firm to appear in that directory.</p>
            <SplitEditor options={svcOptions} note="10"
              parts={d.services.map((s) => ({ key: String(s.category_id), name: catName.get(s.category_id) ?? "", pct: s.pct }))}
              onChange={(p) => set("services", p.map((x) => ({ category_id: Number(x.key), pct: x.pct })))} />
          </div>
        )}

        {section === "industries" && (
          <div className="mt-2">
            <p className="mb-6 text-sm text-muted">The industries your clients work in. The total must be 100%.</p>
            <SplitEditor options={INDUSTRIES.map((n) => ({ key: n, name: n, pct: 0 }))}
              parts={d.industries.map((x) => ({ key: x.name, name: x.name, pct: x.pct }))}
              onChange={(p) => set("industries", p.map((x) => ({ name: x.name, pct: x.pct })))} />
          </div>
        )}

        {section === "clients" && (
          <div className="mt-2">
            <p className="mb-6 text-sm text-muted">How your work splits across client sizes. The total must be 100%.</p>
            <SplitEditor fixed options={[]}
              parts={SIZES.map((n) => ({ key: n, name: n, pct: d.client_split.find((c) => c.name === n)?.pct ?? 0 }))}
              onChange={(p) => set("client_split", p.map((x) => ({ name: x.name, pct: x.pct })))} />
          </div>
        )}

        {section === "diversity" && (
          <div className="mt-2 space-y-3">
            <p className="text-sm text-muted">Buyers who want to work with diverse suppliers can filter by these. Tick the ones that apply and we&apos;ll contact you to confirm before a badge appears.</p>
            {DIVERSITY.map((g) => {
              const on = d.diversity.includes(g.key);
              return (
                <label key={g.key} className={`flex cursor-pointer gap-4 rounded-xl border p-5 ${on ? "border-brand bg-brand/5" : "border-line"}`}>
                  <input type="checkbox" className="mt-1 size-5 accent-[var(--brand)]" checked={on} disabled={d.diversity_na}
                    onChange={() => set("diversity", on ? d.diversity.filter((x) => x !== g.key) : [...d.diversity, g.key])} />
                  <span>
                    <span className="font-medium">{g.t}</span>
                    <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted">{g.points.map((p) => <li key={p}>{p}</li>)}</ul>
                  </span>
                </label>
              );
            })}
            <label className="flex items-center gap-2 pt-2 text-sm">
              <input type="checkbox" className="size-4 accent-[var(--brand)]" checked={d.diversity_na} onChange={(e) => { set("diversity_na", e.target.checked); if (e.target.checked) set("diversity", []); }} />
              This doesn&apos;t apply to my business
            </label>
          </div>
        )}

        <div className="mt-8 flex flex-wrap items-center justify-end gap-4 border-t border-line pt-6">
          {status.error && <p role="alert" className="mr-auto text-sm text-bad">{status.error}</p>}
          {status.ok && <p role="status" className="mr-auto text-sm text-good">✓ {status.ok}</p>}
          <button className="btn-primary" disabled={pending}>{pending ? "Saving…" : section === "diversity" && d.diversity.length ? "Apply for recognition" : "Save changes"}</button>
        </div>
      </form>
    </div>
  );
}
