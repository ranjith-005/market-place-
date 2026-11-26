"use client";

import Link from "next/link";
import { useMemo, useRef, useState, useTransition } from "react";
import { saveProject } from "@/app/actions-dashboard";
import { CopyButton } from "@/components/copy-button";

type Cat = { id: number; name: string; parent: string };
type Mode = "document" | "url" | "manual";
type Privacy = "keep" | "hide_client" | "hide_client_cost";

const INDUSTRIES = ["Advertising & marketing", "Arts, entertainment & music", "Automotive", "Business services", "Consumer products", "eCommerce", "Education", "Energy & natural resources", "Financial services", "Government", "Healthcare & medical", "Hospitality & leisure", "Information technology", "Legal", "Manufacturing", "Media", "Non-profit", "Real estate", "Retail", "Supply chain, logistics & transport", "Telecommunications", "Travel", "Other"];
const SIZES = ["1-10 employees", "11-50 employees", "51-200 employees", "201-500 employees", "501-1,000 employees", "1,001-5,000 employees", "5,001-10,000 employees", "10,001+ employees"];
const FOCUS: Record<string, string[]> = {
  Development: ["React", "Next.js", "Node.js", "iOS", "Android", "Flutter", "React Native", "Python", ".NET", "Shopify", "WordPress", "AWS"],
  Marketing: ["Google Ads", "Meta Ads", "LinkedIn Ads", "Local SEO", "Technical SEO", "B2B", "B2C", "Content strategy", "Email automation"],
  Design: ["Figma", "Brand identity", "Design systems", "Mobile UI", "Web UI", "Packaging", "Motion"],
  "IT Services": ["AWS", "Azure", "Google Cloud", "Microsoft 365", "Zero trust", "SOC 2", "Help desk"],
  "AI & Data": ["LLM apps", "RAG", "AI agents", "Computer vision", "Forecasting", "Data pipelines", "Dashboards"],
  "Business Services": ["Outsourcing", "Multilingual support", "Lead generation", "Recruiting"],
};
const PRIVACY: { v: Privacy; label: string; hint: string }[] = [
  { v: "keep", label: "Keep everything", hint: "Client name and cost range are shown." },
  { v: "hide_client", label: "Hide client name", hint: "Shown as \"a healthcare company\" and the like." },
  { v: "hide_client_cost", label: "Hide client name and cost", hint: "Neither the client nor the cost range is shown." },
];

type Form = {
  client_name: string; client_website: string; title: string; started: string; ended: string; ongoing: boolean; budget: string;
  client_industry: string; client_size: string; service_ids: number[]; focus_areas: string[];
  background: string; challenge: string; solution: string; results: string; images: string[];
};
const EMPTY: Form = { client_name: "", client_website: "", title: "", started: "", ended: "", ongoing: false, budget: "", client_industry: "", client_size: "", service_ids: [], focus_areas: [], background: "", challenge: "", solution: "", results: "", images: [] };

const Icon = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>;
const ICONS = { document: "M12 16V4m0 0L7 9m5-5 5 5M5 20h14", url: "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1", manual: "M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4" };

// Resize an image in the browser to a small JPEG so it fits in the database until file storage exists.
async function shrink(file: File): Promise<string> {
  const img = await createImageBitmap(file);
  const scale = Math.min(1, 1000 / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  for (const q of [0.8, 0.65, 0.5]) { const url = c.toDataURL("image/jpeg", q); if (url.length < 380_000) return url; }
  throw new Error("This image is too detailed to fit. Try a smaller one.");
}

export function ProjectWizard({ categories, slug }: { categories: Cat[]; slug: string }) {
  const [mode, setMode] = useState<Mode>("document");
  const [privacy, setPrivacy] = useState<Privacy>("keep");
  const [f, setF] = useState<Form>(EMPTY);
  const [source, setSource] = useState<"manual" | "url" | "document">("manual");
  const [url, setUrl] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [drag, setDrag] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [svcQ, setSvcQ] = useState("");
  const [focusQ, setFocusQ] = useState("");
  const [savedId, setSavedId] = useState<string | null>(null);
  const [pending, run] = useTransition();
  const fileInput = useRef<HTMLInputElement>(null);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((p) => ({ ...p, [k]: v }));

  const byId = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const focusSuggestions = useMemo(() => {
    const groups = new Set(f.service_ids.map((id) => byId.get(id)?.parent));
    return [...new Set([...groups].flatMap((g) => FOCUS[g ?? ""] ?? []))];
  }, [f.service_ids, byId]);

  async function extract() {
    setError(null); setNote(null); setBusy(true);
    try {
      const body = new FormData();
      if (mode === "url") body.set("url", url); else if (file) body.set("file", file);
      const res = await fetch("/api/project-extract", { method: "POST", body });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "We couldn't read that.");
      const x = data.data as Record<string, string | number | null>;
      setF((p) => ({
        ...p,
        title: String(x.title || p.title), client_name: String(x.client_name || p.client_name), client_website: String(x.client_website || p.client_website),
        client_industry: INDUSTRIES.find((i) => i.toLowerCase().startsWith(String(x.client_industry ?? "").toLowerCase().slice(0, 5)) && x.client_industry) ?? p.client_industry,
        started: /^\d{4}-\d{2}$/.test(String(x.started)) ? String(x.started) : p.started, ended: /^\d{4}-\d{2}$/.test(String(x.ended)) ? String(x.ended) : p.ended,
        budget: x.budget ? String(x.budget) : p.budget,
        background: String(x.background || p.background), challenge: String(x.challenge || p.challenge), solution: String(x.solution || p.solution), results: String(x.results || p.results),
      }));
      setSource(mode === "url" ? "url" : "document");
      setNote(data.used === "ai" ? "We filled in what we found. Check every field before saving." : "We filled in what we could find with basic reading (no AI key on this server). Check and complete every field.");
      setMode("manual");
    } catch (e) {
      setError(e instanceof Error ? e.message : "We couldn't read that.");
    } finally { setBusy(false); }
  }

  async function addImages(list: FileList | null) {
    if (!list) return;
    setError(null);
    try {
      const room = 5 - f.images.length;
      const next = await Promise.all([...list].slice(0, room).filter((x) => /^image\/(jpeg|png|webp)$/.test(x.type)).map(shrink));
      set("images", [...f.images, ...next]);
    } catch (e) { setError(e instanceof Error ? e.message : "That image couldn't be added."); }
  }

  function save(e: React.FormEvent) {
    e.preventDefault(); setError(null);
    run(async () => {
      const r = await saveProject({
        ...f, budget: f.budget ? Math.round(Number(f.budget.replace(/[^\d.]/g, ""))) : null,
        privacy, source, show_on_profile: true,
      });
      if (r.error) { setError(r.error); return; }
      setSavedId(r.id!);
      window.scrollTo({ top: 0 });
    });
  }

  if (savedId) {
    const link = `/review/new?provider=${slug}&project=${savedId}`;
    return (
      <div className="card p-8">
        <p className="text-sm font-medium text-good">✓ Project saved</p>
        <h1 className="mt-1 font-display text-3xl">Two items are ready</h1>
        <ul className="mt-4 space-y-2 text-sm">
          <li><span className="font-medium">Portfolio item:</span> now on your profile.</li>
          <li><span className="font-medium">Review request:</span> send your client this link. The project title is already filled in for them.</li>
        </ul>
        <code className="mt-4 block break-all rounded bg-surface px-3 py-2 text-sm">{link}</code>
        <div className="mt-5 flex flex-wrap gap-2">
          <CopyButton text={link} label="Copy review link" />
          <Link href="/dashboard/projects" className="btn-ghost">Back to projects</Link>
          <button type="button" className="btn-ghost" onClick={() => { setSavedId(null); setF(EMPTY); setMode("document"); setNote(null); }}>Add another</button>
        </div>
      </div>
    );
  }

  const tab = (m: Mode, label: string) => (
    <button type="button" role="tab" aria-selected={mode === m} onClick={() => { setMode(m); setError(null); }}
      className={`flex min-h-12 items-center justify-center gap-2 rounded-lg text-sm font-medium ${mode === m ? "bg-head text-head-ink" : "text-ink hover:bg-card"}`}
      style={{ transition: "background-color 150ms ease, color 150ms ease" }}>
      <Icon d={ICONS[m]} />{label}
    </button>
  );
  const svcMatches = svcQ ? categories.filter((c) => c.name.toLowerCase().includes(svcQ.toLowerCase()) && !f.service_ids.includes(c.id)).slice(0, 8) : [];
  const focusMatches = focusSuggestions.filter((x) => !f.focus_areas.includes(x) && x.toLowerCase().includes(focusQ.toLowerCase()));

  return (
    <div>
      <Link href="/dashboard/projects" className="text-sm font-medium text-brand">← Back to projects</Link>
      <form onSubmit={save} className="card mt-4 p-6 sm:p-8">
        <h1 className="font-display text-3xl">Start a project to create 2 items: a review and a portfolio item</h1>
        <div role="tablist" className="mt-6 grid gap-1 rounded-xl bg-surface p-1.5 sm:grid-cols-3">
          {tab("document", "Upload a document")}{tab("url", "Extract from a URL")}{tab("manual", "Enter manually")}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-muted">You control what your client and buyers see before anything is published.</p>
          <label className="flex items-center gap-2 rounded-lg border border-line bg-card px-3 text-sm">
            <span className="text-muted">Privacy:</span>
            <select value={privacy} onChange={(e) => setPrivacy(e.target.value as Privacy)} className="min-h-11 bg-transparent font-medium outline-none" aria-label="Privacy">
              {PRIVACY.map((p) => <option key={p.v} value={p.v}>{p.label}</option>)}
            </select>
          </label>
        </div>
        <p className="mt-1 text-right text-xs text-muted">{PRIVACY.find((p) => p.v === privacy)!.hint}</p>

        {mode === "document" && (
          <div
            onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
            onDrop={(e) => { e.preventDefault(); setDrag(false); const x = e.dataTransfer.files[0]; if (x) setFile(x); }}
            className={`mt-4 grid place-items-center rounded-xl border-2 border-dashed p-12 text-center ${drag ? "border-brand bg-brand/5" : "border-line bg-paper"}`}>
            <div className="grid size-14 place-items-center rounded-xl border border-line bg-card text-brand"><Icon d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M12 17v-6m0 0-2.5 2.5M12 11l2.5 2.5" /></div>
            <p className="mt-4 font-display text-xl">{file ? file.name : "Drop a case study or signed contract"}</p>
            <p className="mt-1 text-sm text-muted">{file ? `${(file.size / 1024 / 1024).toFixed(1)} MB` : "PDF, DOCX or PPTX · up to 25 MB"}</p>
            <input ref={fileInput} type="file" accept=".pdf,.docx,.pptx" className="sr-only" onChange={(e) => setFile(e.target.files?.[0] ?? null)} aria-label="Choose a file" />
            <div className="mt-4 flex gap-2">
              <button type="button" className="btn-ghost" onClick={() => fileInput.current?.click()}>{file ? "Choose another" : "Upload a file"}</button>
              {file && <button type="button" className="btn-primary" disabled={busy} onClick={extract}>{busy ? "Reading…" : "Extract project details"}</button>}
            </div>
          </div>
        )}

        {mode === "url" && (
          <div className="mt-4 rounded-xl border border-line p-5">
            <label htmlFor="pw-url" className="font-medium">Link to a single case study</label>
            <p className="mt-1 text-sm text-muted">Paste the link to one case study or project page. We read one project per link, so a list of all your work won&apos;t work.</p>
            <input id="pw-url" type="url" className="input mt-3" placeholder="https://yoursite.com/work/project-name" value={url} onChange={(e) => setUrl(e.target.value)} />
            <div className="mt-4 flex justify-end">
              <button type="button" className="btn-primary" disabled={busy || !/^https?:\/\/\S+\.\S+/.test(url)} onClick={extract}>{busy ? "Reading the page…" : "Extract project details →"}</button>
            </div>
          </div>
        )}

        {mode === "manual" && (
          <div className="mt-4 space-y-8 rounded-xl border border-line p-5 sm:p-6">
            <p className="font-medium">Fill in the details below. They become your portfolio item and the starting point of your client&apos;s review.</p>
            {note && <p className="rounded-lg bg-brand/10 p-3 text-sm">{note}</p>}

            <fieldset className="grid gap-5 md:grid-cols-2">
              <legend className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-muted">Project basics</legend>
              <div><label className="label" htmlFor="pw-cn">Client company</label><input id="pw-cn" className="input" required value={f.client_name} onChange={(e) => set("client_name", e.target.value)} placeholder="e.g. Lakeside Clinics" /></div>
              <div><label className="label" htmlFor="pw-cw">Client website</label><input id="pw-cw" type="url" className="input" value={f.client_website} onChange={(e) => set("client_website", e.target.value)} placeholder="https://www.example.com" /></div>
              <div className="md:col-span-2"><label className="label" htmlFor="pw-t">Project title <span className="font-normal text-muted">(optional)</span></label><input id="pw-t" className="input" maxLength={140} value={f.title} onChange={(e) => set("title", e.target.value)} placeholder="Patient portal for six clinics" /></div>
              <div>
                <p className="label">Project timeline</p>
                <p className="-mt-0.5 mb-2 text-xs text-muted">The month the work started and finished.</p>
                <div className="grid grid-cols-2 gap-2">
                  <input aria-label="Start month" type="month" className="input" value={f.started} onChange={(e) => set("started", e.target.value)} />
                  <input aria-label="End month" type="month" className="input" value={f.ended} disabled={f.ongoing} onChange={(e) => set("ended", e.target.value)} />
                </div>
                <label className="mt-2 flex items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-[var(--brand)]" checked={f.ongoing} onChange={(e) => set("ongoing", e.target.checked)} /> Ongoing</label>
              </div>
              <div>
                <label className="label" htmlFor="pw-b">Cost</label>
                <p className="-mt-0.5 mb-2 text-xs text-muted">Buyers only ever see a range, never the exact amount.</p>
                <input id="pw-b" inputMode="numeric" className="input" value={f.budget} onChange={(e) => set("budget", e.target.value)} placeholder="e.g. $75,000" />
              </div>
              <div><label className="label" htmlFor="pw-ind">Client industry</label><select id="pw-ind" className="input" value={f.client_industry} onChange={(e) => set("client_industry", e.target.value)}><option value="">Choose an industry</option>{INDUSTRIES.map((i) => <option key={i}>{i}</option>)}</select></div>
              <div><label className="label" htmlFor="pw-sz">Client company size</label><select id="pw-sz" className="input" value={f.client_size} onChange={(e) => set("client_size", e.target.value)}><option value="">Choose a size</option>{SIZES.map((s) => <option key={s}>{s}</option>)}</select></div>

              <div className="md:col-span-2">
                <label className="label" htmlFor="pw-svc">Service lines</label>
                <p className="-mt-0.5 mb-2 text-xs text-muted">Pick up to 5 for this project.</p>
                {f.service_ids.length > 0 && <div className="mb-2 flex flex-wrap gap-2">{f.service_ids.map((id) => <button key={id} type="button" className="chip border border-brand text-brand" onClick={() => set("service_ids", f.service_ids.filter((x) => x !== id))}>{byId.get(id)?.name} ✕</button>)}</div>}
                <div className="relative">
                  <input id="pw-svc" className="input rounded-full pl-10" disabled={f.service_ids.length >= 5} value={svcQ} onChange={(e) => setSvcQ(e.target.value)} placeholder={f.service_ids.length >= 5 ? "5 picked" : "Search for SEO, web development…"} autoComplete="off" />
                  <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"><Icon d="M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14zm10 3-5-5" /></span>
                  {svcMatches.length > 0 && (
                    <ul className="absolute z-10 mt-1 w-full overflow-hidden rounded-xl border border-line bg-card shadow-lg">
                      {svcMatches.map((c) => <li key={c.id}><button type="button" className="flex min-h-10 w-full justify-between px-4 text-left text-sm hover:bg-surface" onClick={() => { set("service_ids", [...f.service_ids, c.id]); setSvcQ(""); }}>{c.name}<span className="text-muted">{c.parent}</span></button></li>)}
                    </ul>
                  )}
                </div>
              </div>

              <div className="md:col-span-2">
                <label className="label" htmlFor="pw-fa">Focus areas <span className="font-normal text-muted">(optional)</span></label>
                <p className="-mt-0.5 mb-2 text-xs text-muted">Tools, platforms or specialities, based on the service lines you picked. Up to 5.</p>
                {f.focus_areas.length > 0 && <div className="mb-2 flex flex-wrap gap-2">{f.focus_areas.map((x) => <button key={x} type="button" className="chip border border-brand text-brand" onClick={() => set("focus_areas", f.focus_areas.filter((y) => y !== x))}>{x} ✕</button>)}</div>}
                <input id="pw-fa" className="input rounded-full" disabled={f.focus_areas.length >= 5} value={focusQ} onChange={(e) => setFocusQ(e.target.value)} autoComplete="off"
                  onKeyDown={(e) => { if (e.key === "Enter" && focusQ.trim()) { e.preventDefault(); if (!f.focus_areas.includes(focusQ.trim())) set("focus_areas", [...f.focus_areas, focusQ.trim()].slice(0, 5)); setFocusQ(""); } }}
                  placeholder={f.service_ids.length ? "Search or type and press Enter" : "Pick a service line first, or type your own"} />
                {focusMatches.length > 0 && f.focus_areas.length < 5 && (
                  <div className="mt-2 flex flex-wrap gap-2">{focusMatches.slice(0, 12).map((x) => <button key={x} type="button" className="chip border border-line hover:text-ink" onClick={() => set("focus_areas", [...f.focus_areas, x])}>+ {x}</button>)}</div>
                )}
              </div>
            </fieldset>

            <fieldset className="space-y-5">
              <legend className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-muted">The story</legend>
              {([
                ["background", "Client background", "Who the client is, their industry, and what they hired you to do."],
                ["challenge", "Challenge", "The problem the client needed solved."],
                ["solution", "Solution and deliverables", "What you did, and what you delivered."],
                ["results", "Results and metrics", "What changed: outcomes, numbers, impact. (Optional)"],
              ] as const).map(([k, label, ph]) => (
                <div key={k}>
                  <label className="label" htmlFor={`pw-${k}`}>{label}</label>
                  <textarea id={`pw-${k}`} rows={3} maxLength={1500} required={k !== "results"} minLength={k !== "results" ? 20 : undefined} className="input" placeholder={ph} value={f[k]} onChange={(e) => set(k, e.target.value)} />
                </div>
              ))}
            </fieldset>

            <fieldset>
              <legend className="mb-1 text-xs font-semibold uppercase tracking-[0.14em] text-muted">Images · optional</legend>
              <p className="font-medium">Add images</p>
              <p className="text-sm text-muted">Up to 5. They illustrate the portfolio item. Recommended size 1000 × 700 px.</p>
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-5">
                {f.images.map((src, i) => (
                  <div key={i} className="group relative aspect-[10/7] overflow-hidden rounded-lg border border-line">
                    {/* eslint-disable-next-line @next/next/no-img-element -- local data URL preview */}
                    <img src={src} alt={`Project image ${i + 1}`} className="size-full object-cover" />
                    <button type="button" aria-label={`Remove image ${i + 1}`} onClick={() => set("images", f.images.filter((_, j) => j !== i))} className="absolute right-1 top-1 grid size-8 place-items-center rounded-full bg-head/80 text-sm text-white">✕</button>
                  </div>
                ))}
                {f.images.length < 5 && (
                  <label className="grid aspect-[10/7] cursor-pointer place-items-center rounded-lg border-2 border-dashed border-line text-sm text-muted hover:border-brand hover:text-brand">
                    + Add
                    <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={(e) => { addImages(e.target.files); e.target.value = ""; }} />
                  </label>
                )}
              </div>
            </fieldset>
          </div>
        )}

        {error && <p role="alert" className="mt-5 rounded-lg bg-bad/10 p-3 text-sm text-bad">{error}</p>}

        <div className="mt-8 flex items-center justify-between gap-3 border-t border-line pt-6">
          <Link href="/dashboard/projects" className="text-sm font-medium text-muted hover:text-ink">← Back</Link>
          {mode === "manual" && <button className="btn-primary" disabled={pending}>{pending ? "Saving…" : "Create project →"}</button>}
        </div>
      </form>
    </div>
  );
}
