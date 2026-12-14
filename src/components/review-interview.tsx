"use client";

import { useEffect, useRef, useState } from "react";
import { submitInterviewReview } from "@/app/actions-parity";

type Msg = { role: "user" | "assistant"; content: string };
type Draft = {
  project_title: string; background: string; outcome: string; rating_quality: number; rating_schedule: number;
  rating_cost: number; rating_refer: number; project_budget: number | null; project_months: number | null;
};

export function ReviewInterview({ providerId, slug, firm, defaultName }: { providerId: string; slug: string; firm: string; defaultName?: string }) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [who, setWho] = useState({ reviewer_name: defaultName ?? "", reviewer_title: "", reviewer_company: "" });
  const end = useRef<HTMLDivElement>(null);

  async function step(transcript: Msg[]) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/review-interview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ firm, transcript }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Something went wrong");
      if (data.done && data.review) setDraft(data.review);
      else setMsgs([...transcript, { role: "assistant", content: data.question }]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => { end.current?.scrollIntoView({ block: "nearest" }); }, [msgs, draft]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim() || busy) return;
    const next = [...msgs, { role: "user" as const, content: input.trim() }];
    setMsgs(next);
    setInput("");
    await step(next);
  }

  async function publish() {
    if (!draft) return;
    setBusy(true);
    const result = await submitInterviewReview({ provider_id: providerId, slug, ...who, ...draft });
    // a successful submit redirects; only errors come back here
    if (result?.error) setError(result.error);
    setBusy(false);
  }

  return (
    <div className="space-y-4">
      <ol className="space-y-3" aria-live="polite">
        {msgs.map((m, i) => (
          <li key={i} className={`max-w-[85%] rounded-xl p-3 text-sm ${m.role === "user" ? "ml-auto bg-brand text-brand-ink" : "bg-surface"}`}>
            {m.content}
          </li>
        ))}
        {busy && !draft && <li className="w-24 rounded-xl bg-surface p-3 text-sm text-muted">Thinking…</li>}
      </ol>

      {msgs.length === 0 && !draft && !busy && (
        <button className="btn-primary" onClick={() => step([])}>Start the interview</button>
      )}
      {draft ? (
        <div className="card space-y-4 p-5">
          <h2 className="font-display text-xl">Check your review</h2>
          <p className="text-sm text-muted">Edit anything that isn&apos;t right. A person on our team reads it before it&apos;s published.</p>
          <div className="grid gap-3 sm:grid-cols-3">
            <div><label className="label" htmlFor="i-name">Your name</label><input id="i-name" className="input" value={who.reviewer_name} onChange={(e) => setWho({ ...who, reviewer_name: e.target.value })} required /></div>
            <div><label className="label" htmlFor="i-title">Job title</label><input id="i-title" className="input" value={who.reviewer_title} onChange={(e) => setWho({ ...who, reviewer_title: e.target.value })} /></div>
            <div><label className="label" htmlFor="i-co">Company</label><input id="i-co" className="input" value={who.reviewer_company} onChange={(e) => setWho({ ...who, reviewer_company: e.target.value })} required /></div>
          </div>
          <div><label className="label" htmlFor="i-pt">Project</label><input id="i-pt" className="input" value={draft.project_title} onChange={(e) => setDraft({ ...draft, project_title: e.target.value })} /></div>
          <div><label className="label" htmlFor="i-bg">Background</label><textarea id="i-bg" rows={3} className="input" value={draft.background} onChange={(e) => setDraft({ ...draft, background: e.target.value })} /></div>
          <div><label className="label" htmlFor="i-out">Outcome</label><textarea id="i-out" rows={3} className="input" value={draft.outcome} onChange={(e) => setDraft({ ...draft, outcome: e.target.value })} /></div>
          <p className="text-sm">Ratings: quality {draft.rating_quality}, schedule {draft.rating_schedule}, cost {draft.rating_cost}, would refer {draft.rating_refer} (out of 5)</p>
          <button className="btn-primary" disabled={busy || !who.reviewer_name || !who.reviewer_company} onClick={publish}>Submit for review</button>
        </div>
      ) : msgs.length > 0 && (
        <form onSubmit={send} className="flex gap-2">
          <label htmlFor="i-input" className="sr-only">Your answer</label>
          <input id="i-input" className="input" value={input} onChange={(e) => setInput(e.target.value)} disabled={busy} autoComplete="off" />
          <button className="btn-primary" disabled={busy || !input.trim()}>Send</button>
        </form>
      )}
      {error && <p role="alert" className="text-sm text-bad">{error}</p>}
      <div ref={end} />
    </div>
  );
}
