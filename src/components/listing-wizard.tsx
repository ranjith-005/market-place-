"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { saveOnboarding } from "@/app/actions-onboarding";
import { BRAND } from "@/lib/brand";

type Cat = { id: number; parent_id: number | null; slug: string; name: string };
type Loc = { country: string; city: string; street: string; phone: string; employees: string };
type Svc = { category_id: number; focus_pct: number };
export type WizardData = {
  full_name: string; job_title: string; name: string; website: string; sales_email: string; scheduling_link: string;
  phone: string; founded: string; team_size: string; tagline: string; description: string; min_project: string;
  hourly_rate: string; locations: Loc[]; services: Svc[];
};

const STEPS = ["About you", "Company information", "Project size and rate", "Locations", "Service lines"];
const TEAM = ["2-9", "10-49", "50-249", "250-999", "1000+"];
const SITE_TEAM = ["1", ...TEAM];
const RATES = ["<25", "25-49", "50-99", "100-149", "150-199", "200+"];
const MIN_PROJECT = [1000, 5000, 10000, 25000, 50000, 75000, 100000, 250000];
const YEARS = Array.from({ length: 2026 - 1950 + 1 }, (_, i) => 2026 - i);
const COUNTRIES = ["India", "United States", "United Kingdom", "Canada", "Australia", "Germany", "Poland", "Ukraine", "Netherlands", "Spain", "Portugal", "France", "Singapore", "UAE", "Philippines", "Brazil", "Mexico", "Argentina", "Romania"];
const SLICE = ["#1b6a89", "#5ccb95", "#2f8f9d", "#17313b", "#7fb8cc", "#3aa676", "#0f4c63", "#9ed8bb", "#4f7f8f", "#2b5d4a"];
const usd = (n: number) => `$${n.toLocaleString("en-US")}`;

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

function Progress({ step, done }: { step: number; done: boolean }) {
  return (
    <div className="grid grid-cols-5 gap-1" role="progressbar" aria-label="Listing progress" aria-valuemin={0} aria-valuemax={5} aria-valuenow={done ? 5 : step - 1}>
      {STEPS.map((s, i) => {
        const fill = done || i < step - 1 ? 1 : i === step - 1 ? 0.5 : 0;
        return (
          <div key={s} className="h-2 overflow-hidden bg-head-ink/85" title={s}>
            <div className="h-full origin-left bg-progress" style={{ transform: `scaleX(${fill})`, transition: "transform 450ms var(--ease-out)" }} />
          </div>
        );
      })}
    </div>
  );
}

function Pie({ items, names }: { items: Svc[]; names: Map<number, string> }) {
  const total = items.reduce((a, s) => a + s.focus_pct, 0);
  const r = 90;
  const shown = items.filter((s) => s.focus_pct > 0);
  const starts = shown.map((_, i) => -Math.PI / 2 + shown.slice(0, i).reduce((a, s) => a + (s.focus_pct / 100) * Math.PI * 2, 0));
  return (
    <svg viewBox="-100 -100 200 200" className="mx-auto w-full max-w-[260px]" role="img" aria-label={`Service mix, ${total}% allocated`}>
      <circle r={r} fill="var(--surface)" />
      {shown.map((s, i) => {
        const a = (s.focus_pct / 100) * Math.PI * 2;
        const from = starts[i], to = from + a;
        const x1 = Math.cos(from) * r, y1 = Math.sin(from) * r;
        const mid = from + a / 2;
        const x2 = Math.cos(to) * r, y2 = Math.sin(to) * r;
        const d = s.focus_pct >= 100 ? undefined : `M0 0 L${x1} ${y1} A${r} ${r} 0 ${a > Math.PI ? 1 : 0} 1 ${x2} ${y2} Z`;
        return (
          <g key={s.category_id}>
            {d ? <path d={d} fill={SLICE[i % SLICE.length]} stroke="var(--card)" strokeWidth="1.5" /> : <circle r={r} fill={SLICE[i % SLICE.length]} />}
            {s.focus_pct >= 8 && (
              <text x={d ? Math.cos(mid) * r * 0.62 : 0} y={d ? Math.sin(mid) * r * 0.62 : 0} textAnchor="middle" dominantBaseline="central" fontSize="11" fontWeight="600" fill="#ffffff" stroke="rgb(0 0 0 / .25)" strokeWidth="0.4">
                {s.focus_pct}
              </text>
            )}
            <title>{`${names.get(s.category_id)}: ${s.focus_pct}%`}</title>
          </g>
        );
      })}
    </svg>
  );
}

export function ListingWizard({ initial, categories, startStep, editing: editingProp }: { initial: WizardData; categories: Cat[]; startStep: number; editing: boolean }) {
  // saving refreshes server props, so remember whether this visit began as a new listing or an edit
  const [editing] = useState(editingProp);
  const [d, setD] = useState<WizardData>(initial);
  const [step, setStep] = useState(startStep);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter();
  const set = <K extends keyof WizardData>(k: K, v: WizardData[K]) => setD((p) => ({ ...p, [k]: v }));
  const setLoc = (i: number, k: keyof Loc, v: string) => set("locations", d.locations.map((l, j) => (j === i ? { ...l, [k]: v } : l)));

  const names = useMemo(() => new Map(categories.map((c) => [c.id, c.name])), [categories]);
  const groups = useMemo(() => categories.filter((c) => !c.parent_id).map((g) => ({ ...g, kids: categories.filter((c) => c.parent_id === g.id) })), [categories]);
  const total = d.services.reduce((a, s) => a + s.focus_pct, 0);
  const picked = new Set(d.services.map((s) => s.category_id));

  const payload = () => ({
    ...d,
    founded: d.founded ? Number(d.founded) : null,
    min_project: d.min_project ? Number(d.min_project) : null,
  });

  function save(nextStep: number, submit: boolean, after?: () => void) {
    setError(null);
    start(async () => {
      const r = await saveOnboarding(payload(), nextStep, submit);
      if (r.error) return setError(r.error);
      after?.();
    });
  }

  function next(e: React.FormEvent) {
    e.preventDefault();
    if (step < 5) {
      // a draft is saved once the company has a name, so Save & exit never loses work
      if (d.name.trim().length >= 2) save(step + 1, false, () => setStep(step + 1));
      else setStep(step + 1);
      window.scrollTo({ top: 0 });
    } else {
      save(5, true, () => setDone(true));
    }
  }

  function saveAndExit() {
    if (d.name.trim().length < 2) return router.push("/dashboard");
    save(step, false, () => router.push("/dashboard"));
  }

  // shares 100% across the list in steps of 5, so adding or removing a service keeps the total whole
  const even = (list: Svc[]) => {
    const n = list.length;
    if (!n) return list;
    const base = Math.floor(100 / n / 5) * 5;
    let rest = 100 - base * n;
    return list.map((s) => { const extra = rest >= 5 ? 5 : rest; rest -= extra; return { ...s, focus_pct: base + extra }; });
  };
  function toggle(id: number) {
    set("services", even(picked.has(id) ? d.services.filter((s) => s.category_id !== id) : [...d.services, { category_id: id, focus_pct: 0 }]));
  }
  const spread = () => set("services", even(d.services));

  const back = step > 1 && (
    <button type="button" onClick={() => { setStep(step - 1); setError(null); }} className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline">
      ← {STEPS[step - 2]}
    </button>
  );

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-20 bg-head text-head-ink">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <Link href="/" className="font-display text-xl text-head-ink">{BRAND.name}</Link>
          {!done && (
            <button type="button" onClick={saveAndExit} disabled={pending} className="text-sm font-medium underline underline-offset-4 hover:text-head-ink/80">
              Save and exit
            </button>
          )}
        </div>
        <Progress step={step} done={done} />
      </header>

      <main id="main" className="px-4 py-10 sm:py-14">
        {done ? (
          <div className="mx-auto max-w-3xl text-center">
            <div className="mx-auto grid size-14 place-items-center rounded-full bg-brand/15 text-brand" aria-hidden>
              <svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
            </div>
            <h1 className="mt-5 font-display text-4xl">{editing ? "Listing updated" : "Your listing is in review"}</h1>
            <p className="mx-auto mt-3 max-w-xl text-muted">
              {editing
                ? "Your changes are saved."
                : "A person on our team checks every new firm, usually within two working days. Until then your profile isn't shown in the directory."}
            </p>

            <div className="mt-10 grid gap-4 text-left sm:grid-cols-2">
              <div className="card p-6">
                <p className="text-sm text-muted">What you have now</p>
                <h2 className="mt-1 font-display text-2xl">Free listing</h2>
                <ul className="mt-5 space-y-3 text-sm">
                  {["Company profile with services and locations", "Collect client reviews with your own link", "Get quote requests and project invitations", "Ranked by the same published formula as every firm"].map((t) => (
                    <li key={t} className="flex gap-2"><span className="text-brand">✓</span>{t}</li>
                  ))}
                </ul>
              </div>
              <div className="card border-brand/40 p-6">
                <p className="text-sm text-brand">Optional</p>
                <h2 className="mt-1 font-display text-2xl">Verified badge</h2>
                <ul className="mt-5 space-y-3 text-sm">
                  {["We check your business registration", "We phone your first three reviewers", "A Verified badge on your profile and cards", "It never changes your score or your rank"].map((t) => (
                    <li key={t} className="flex gap-2"><span className="text-brand">✓</span>{t}</li>
                  ))}
                </ul>
                <a href="mailto:verify@vettd.example?subject=Verification" className="btn-primary mt-6 w-full">Ask for verification</a>
              </div>
            </div>
            <a href="/dashboard" className="btn-ghost mt-8">Go to your dashboard</a>
          </div>
        ) : (
          <form onSubmit={next} className={`card mx-auto p-6 sm:p-10 ${step === 5 ? "max-w-5xl" : "max-w-3xl"}`}>
            <p className="text-center text-xs font-medium uppercase tracking-[0.2em] text-muted">Step {step} of 5</p>
            <h1 className="mt-2 text-center font-display text-3xl sm:text-4xl">{STEPS[step - 1]}</h1>

            {step === 1 && (
              <>
                <p className="mt-2 text-center text-muted">Buyers see who runs the listing. Every field is required unless it says optional.</p>
                <div className="mt-8 grid gap-5 sm:grid-cols-2">
                  <Field id="w-fn" label="Your name"><input id="w-fn" className="input" required value={d.full_name} onChange={(e) => set("full_name", e.target.value)} autoComplete="name" /></Field>
                  <Field id="w-jt" label="Job title"><input id="w-jt" className="input" required value={d.job_title} onChange={(e) => set("job_title", e.target.value)} autoComplete="organization-title" /></Field>
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <p className="mt-2 text-center text-muted">Every field is required unless it says optional.</p>
                <div className="mt-8 grid gap-5 sm:grid-cols-2">
                  <Field id="w-name" label="Company name"><input id="w-name" className="input" required minLength={2} value={d.name} onChange={(e) => set("name", e.target.value)} autoComplete="organization" /></Field>
                  <Field id="w-web" label="Company website"><input id="w-web" type="url" className="input" required placeholder="https://" value={d.website} onChange={(e) => set("website", e.target.value)} /></Field>
                  <Field id="w-se" label="Sales email" hint="Quote requests go here."><input id="w-se" type="email" className="input" required value={d.sales_email} onChange={(e) => set("sales_email", e.target.value)} /></Field>
                  <Field id="w-sl" label="Scheduling link" optional hint="A calendar link buyers can book from."><input id="w-sl" type="url" className="input" placeholder="https://" value={d.scheduling_link} onChange={(e) => set("scheduling_link", e.target.value)} /></Field>
                  <Field id="w-ph" label="Admin contact phone" optional hint="Only our team sees this."><input id="w-ph" type="tel" className="input" value={d.phone} onChange={(e) => set("phone", e.target.value)} autoComplete="tel" /></Field>
                  <Field id="w-fy" label="Founding year">
                    <select id="w-fy" className="input" required value={d.founded} onChange={(e) => set("founded", e.target.value)}>
                      <option value="">Choose a year</option>
                      {YEARS.map((y) => <option key={y}>{y}</option>)}
                    </select>
                  </Field>
                  <Field id="w-ts" label="Total employees">
                    <select id="w-ts" className="input" required value={d.team_size} onChange={(e) => set("team_size", e.target.value)}>
                      <option value="">Choose a size</option>
                      {TEAM.map((t) => <option key={t}>{t}</option>)}
                    </select>
                  </Field>
                  <Field id="w-tg" label="Tagline">
                    <div className="relative">
                      <input id="w-tg" className="input pr-16" required maxLength={50} placeholder="What you do, in a line" value={d.tagline} onChange={(e) => set("tagline", e.target.value)} />
                      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs tabular-nums text-muted">{d.tagline.length} / 50</span>
                    </div>
                  </Field>
                  <div className="sm:col-span-2">
                    <Field id="w-desc" label="Description">
                      <textarea id="w-desc" rows={6} className="input" required minLength={50} maxLength={2000} placeholder="What you build, who for, and what makes your team different." value={d.description} onChange={(e) => set("description", e.target.value)} />
                    </Field>
                    <p className="mt-1 text-right text-xs tabular-nums text-muted">{d.description.length} / 2000</p>
                  </div>
                </div>
              </>
            )}

            {step === 3 && (
              <>
                <p className="mt-2 text-center text-muted">Buyers filter the directory by these two numbers.</p>
                <div className="mt-8 grid gap-5 sm:grid-cols-2">
                  <Field id="w-mp" label="Minimum project size">
                    <select id="w-mp" className="input" required value={d.min_project} onChange={(e) => set("min_project", e.target.value)}>
                      <option value="">Choose an amount</option>
                      {MIN_PROJECT.map((n) => <option key={n} value={n}>{usd(n)}+</option>)}
                    </select>
                  </Field>
                  <Field id="w-hr" label="Average hourly rate">
                    <select id="w-hr" className="input" required value={d.hourly_rate} onChange={(e) => set("hourly_rate", e.target.value)}>
                      <option value="">Choose a rate</option>
                      {RATES.map((r) => <option key={r} value={r}>${r} / hr</option>)}
                    </select>
                  </Field>
                </div>
              </>
            )}

            {step === 4 && (
              <>
                <p className="mt-2 text-center text-muted">The first location is your headquarters. Buyers search by country and city.</p>
                <datalist id="w-countries">{COUNTRIES.map((c) => <option key={c} value={c} />)}</datalist>
                <div className="mt-8 space-y-4">
                  {d.locations.map((l, i) => (
                    <fieldset key={i} className="rounded-xl border border-line p-5">
                      <div className="mb-4 flex items-center justify-between">
                        <legend className="font-medium">{i === 0 ? "Headquarters" : `Location ${i + 1}`}</legend>
                        {i > 0 && (
                          <button type="button" className="text-sm text-muted hover:text-bad" onClick={() => set("locations", d.locations.filter((_, j) => j !== i))}>Remove</button>
                        )}
                      </div>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <Field id={`w-c${i}`} label="Country"><input id={`w-c${i}`} list="w-countries" className="input" required value={l.country} onChange={(e) => setLoc(i, "country", e.target.value)} autoComplete="country-name" /></Field>
                        <Field id={`w-ci${i}`} label="City"><input id={`w-ci${i}`} className="input" required value={l.city} onChange={(e) => setLoc(i, "city", e.target.value)} autoComplete="address-level2" /></Field>
                        <div className="sm:col-span-2">
                          <Field id={`w-st${i}`} label="Street or district" optional hint="We show the district, never a full street address."><input id={`w-st${i}`} className="input" value={l.street} onChange={(e) => setLoc(i, "street", e.target.value)} /></Field>
                        </div>
                        <Field id={`w-lp${i}`} label="Phone number" optional><input id={`w-lp${i}`} type="tel" className="input" value={l.phone} onChange={(e) => setLoc(i, "phone", e.target.value)} /></Field>
                        <Field id={`w-le${i}`} label="Employees at this location" optional>
                          <select id={`w-le${i}`} className="input" value={l.employees} onChange={(e) => setLoc(i, "employees", e.target.value)}>
                            <option value="">Choose a size</option>
                            {SITE_TEAM.map((t) => <option key={t}>{t}</option>)}
                          </select>
                        </Field>
                      </div>
                    </fieldset>
                  ))}
                  {d.locations.length < 10 && (
                    <button type="button" className="btn-ghost w-full" onClick={() => set("locations", [...d.locations, { country: "", city: "", street: "", phone: "", employees: "" }])}>
                      + Add another location
                    </button>
                  )}
                </div>
              </>
            )}

            {step === 5 && (
              <>
                <p className="mx-auto mt-2 max-w-2xl text-center text-muted">
                  Split your work across the services you offer. The total must be 100%. <strong className="font-medium text-ink">A service needs 10% or more</strong> for your firm to appear in that directory.
                </p>
                <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_minmax(0,1.1fr)]">
                  <div>
                    <label htmlFor="w-q" className="text-sm font-medium">Find a service</label>
                    <input id="w-q" className="input mt-1" placeholder="Search services" value={query} onChange={(e) => setQuery(e.target.value)} />
                    <div className="mt-5 space-y-5">
                      {groups.map((g) => {
                        const kids = g.kids.filter((k) => k.name.toLowerCase().includes(query.toLowerCase()));
                        if (!kids.length) return null;
                        const count = g.kids.filter((k) => picked.has(k.id)).length;
                        return (
                          <details key={`${g.id}-${query ? "q" : ""}`} open={Boolean(query) || count > 0} className="group border-b border-line pb-3">
                            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between text-sm font-medium [&::-webkit-details-marker]:hidden">
                              <span>{g.name} {count > 0 && <span className="ml-1 rounded-full bg-brand px-2 text-xs text-brand-ink">{count}</span>}</span>
                              <span className="text-lg text-muted transition-transform duration-200 group-open:rotate-45" aria-hidden>+</span>
                            </summary>
                            <div className="mt-1 flex flex-wrap gap-2">
                              {kids.map((k) => {
                                const on = picked.has(k.id);
                                return (
                                  <button type="button" key={k.id} aria-pressed={on} onClick={() => toggle(k.id)}
                                    className={`press min-h-9 rounded-full border px-3 text-sm transition-colors ${on ? "border-brand bg-brand/15 text-brand" : "border-line text-muted hover:text-ink"}`}
                                    style={{ transition: "transform 160ms var(--ease-out), color 150ms ease, background-color 150ms ease" }}>
                                    {on ? "✓ " : "+ "}{k.name}
                                  </button>
                                );
                              })}
                            </div>
                          </details>
                        );
                      })}
                    </div>
                  </div>

                  <div className="lg:sticky lg:top-32 lg:self-start">
                    <Pie items={d.services} names={names} />
                    <div className="mt-4 flex items-center justify-between border-t border-line pt-4">
                      <span className="font-display text-xl">Total</span>
                      <span className={`font-display text-2xl tabular-nums ${total === 100 ? "text-brand" : total > 100 ? "text-bad" : ""}`}>{total}%</span>
                    </div>
                    {d.services.length > 1 && (
                      <button type="button" onClick={spread} className="mt-2 text-sm text-brand underline underline-offset-4">Split evenly</button>
                    )}
                    <ul className="mt-5 space-y-4">
                      {d.services.map((s, i) => (
                        <li key={s.category_id}>
                          <div className="flex items-center gap-2 text-sm">
                            <span className="size-2.5 rounded-full" style={{ background: SLICE[i % SLICE.length] }} aria-hidden />
                            <span className="flex-1">{names.get(s.category_id)}</span>
                            {s.focus_pct > 0 && s.focus_pct < 10 && <span className="text-xs text-bad">under 10%</span>}
                            <input aria-label={`${names.get(s.category_id)} percent`} type="number" min={0} max={100} step={5} value={s.focus_pct}
                              onChange={(e) => set("services", d.services.map((x) => x.category_id === s.category_id ? { ...x, focus_pct: Math.max(0, Math.min(100, Number(e.target.value) || 0)) } : x))}
                              className="input min-h-9 w-20 px-2 py-1 text-right tabular-nums" />
                            <button type="button" aria-label={`Remove ${names.get(s.category_id)}`} onClick={() => toggle(s.category_id)} className="grid size-9 place-items-center rounded-lg text-muted hover:text-bad">✕</button>
                          </div>
                          <input type="range" min={0} max={100} step={5} value={s.focus_pct} aria-label={`${names.get(s.category_id)} share`}
                            onChange={(e) => set("services", d.services.map((x) => x.category_id === s.category_id ? { ...x, focus_pct: Number(e.target.value) } : x))}
                            className="mt-1 w-full accent-[var(--brand)]" />
                        </li>
                      ))}
                      {!d.services.length && <li className="text-sm text-muted">Pick services on the left to start.</li>}
                    </ul>
                  </div>
                </div>
              </>
            )}

            {error && <p role="alert" className="mt-6 rounded-lg bg-bad/10 p-3 text-sm text-bad">{error}</p>}

            <div className="mt-10 flex items-center justify-between gap-3">
              <span>{back}</span>
              <button className="btn-primary" disabled={pending || (step === 5 && total !== 100)}>
                {pending ? "Saving…" : step < 5 ? `${STEPS[step]} →` : editing ? "Save listing" : "Submit for review"}
              </button>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}
