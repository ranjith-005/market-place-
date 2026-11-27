"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

const POPULAR = ["Set up a Shopify store", "Improve my SEO rankings", "Get more qualified leads", "Build a mobile app", "Redesign our website", "Move to the cloud"];

export function QuoteHero() {
  const [mode, setMode] = useState<"match" | "browse">("match");
  const [q, setQ] = useState("");
  const router = useRouter();
  const go = (text: string) => {
    const t = text.trim();
    if (mode === "match") router.push(`/projects/new${t ? `?brief=${encodeURIComponent(t)}` : ""}`);
    else router.push(`/directory${t ? `?q=${encodeURIComponent(t)}` : ""}`);
  };

  return (
    <div>
      <div role="tablist" aria-label="How do you want to find a firm?" className="inline-flex rounded-full border-2 border-head p-1">
        {([["match", "Let us match you"], ["browse", "Browse on your own"]] as const).map(([m, label]) => (
          <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => setMode(m)}
            className={`flex min-h-12 items-center gap-2 rounded-full px-6 text-lg font-semibold ${mode === m ? "bg-head text-head-ink" : "text-ink"}`}
            style={{ transition: "background-color 180ms ease, color 180ms ease" }}>
            {m === "match" && <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden><path d="M12 3l1.8 4.7 4.7 1.8-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z" /></svg>}
            {label}
          </button>
        ))}
      </div>
      <form onSubmit={(e) => { e.preventDefault(); go(q); }} className="mt-8 flex flex-col gap-3 sm:flex-row">
        <label htmlFor="gq" className="sr-only">What do you need help with?</label>
        <input id="gq" value={q} onChange={(e) => setQ(e.target.value)} placeholder="What do you need help with?"
          className="min-h-16 flex-1 rounded-xl border border-line bg-card px-6 text-lg outline-none focus:border-brand focus:ring-2 focus:ring-brand/15" />
        <button className="btn-primary min-h-16 rounded-xl px-10 text-lg">{mode === "match" ? "Post a project" : "Search firms"}</button>
      </form>
      <p className="mt-8 text-sm font-medium uppercase tracking-[0.18em]">Popular searches</p>
      <div className="mt-3 flex flex-wrap gap-3">
        {POPULAR.map((p) => (
          <button key={p} type="button" onClick={() => go(p)} className="press inline-flex min-h-12 items-center gap-3 rounded-xl border border-line bg-surface px-4 hover:border-brand/40"
            style={{ transition: "transform 160ms var(--ease-out), border-color 150ms ease" }}>
            <svg viewBox="0 0 24 24" className="size-5 text-muted" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden><path d="M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14zm10 3-5-5" /></svg>
            {p}
          </button>
        ))}
      </div>
    </div>
  );
}
