"use client";

import Link from "next/link";
import { Fragment, useEffect, useRef, useState } from "react";

type Msg = { role: "user" | "assistant"; content: string };

// Renders [Name](/path) links from the assistant; everything else stays plain text.
function RichText({ text }: { text: string }) {
  const parts = text.split(/(\[[^\]]+\]\(\/[^)\s]+\))/g);
  return (
    <>
      {parts.map((part, i) => {
        const m = part.match(/^\[([^\]]+)\]\((\/[^)\s]+)\)$/);
        return m ? <Link key={i} href={m[2]} className="underline">{m[1]}</Link> : <Fragment key={i}>{part}</Fragment>;
      })}
    </>
  );
}

const STARTERS = ["SEO firms under $50 an hour", "Best-rated mobile app developers in India", "Who is good for a $20k Shopify build?"];

export function AssistantChat({ compact = false }: { compact?: boolean }) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ block: "nearest" }); }, [msgs, busy]);

  async function ask(text: string) {
    if (!text.trim() || busy) return;
    const next = [...msgs, { role: "user" as const, content: text.trim() }].slice(-20);
    setMsgs(next);
    setInput("");
    setBusy(true);
    try {
      const res = await fetch("/api/assistant", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages: next }) });
      const data = await res.json();
      setMsgs([...next, { role: "assistant", content: data.reply ?? data.error ?? "No answer." }]);
    } catch {
      setMsgs([...next, { role: "assistant", content: "I couldn't reach the server." }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex h-full flex-col">
      <div className={`flex-1 space-y-3 overflow-y-auto ${compact ? "max-h-[50vh] p-4" : ""}`} aria-live="polite">
        {msgs.length === 0 && (
          <div className="space-y-2">
            <p className="text-sm text-muted">Ask for firms by service, budget, location or rating. Answers come from the live directory.</p>
            <div className="flex flex-wrap gap-2">
              {STARTERS.map((s) => <button key={s} className="chip press min-h-9 hover:text-ink" onClick={() => ask(s)}>{s}</button>)}
            </div>
          </div>
        )}
        {msgs.map((m, i) => (
          <div key={i} className={`max-w-[90%] whitespace-pre-line rounded-xl p-3 text-sm ${m.role === "user" ? "ml-auto bg-brand text-brand-ink" : "bg-surface"}`}>
            {m.role === "assistant" ? <RichText text={m.content} /> : m.content}
          </div>
        ))}
        {busy && <div className="w-28 rounded-xl bg-surface p-3 text-sm text-muted">Searching…</div>}
        <div ref={end} />
      </div>
      <form onSubmit={(e) => { e.preventDefault(); ask(input); }} className={`flex gap-2 ${compact ? "border-t border-line p-3" : "mt-4"}`}>
        <label htmlFor={compact ? "as-mini" : "as-full"} className="sr-only">Ask the assistant</label>
        <input id={compact ? "as-mini" : "as-full"} className="input" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Find me a firm that…" autoComplete="off" disabled={busy} />
        <button className="btn-primary" disabled={busy || !input.trim()}>Ask</button>
      </form>
    </div>
  );
}

export function AssistantWidget() {
  const [open, setOpen] = useState(false);
  return (
    <div className="fixed bottom-4 right-4 z-30">
      {open && (
        <div role="dialog" aria-label="Vettd assistant" className="card mb-3 w-[min(92vw,380px)] overflow-hidden shadow-2xl">
          <div className="flex items-center justify-between border-b border-line px-4 py-2">
            <span className="font-medium">Vettd assistant</span>
            <button className="btn-ghost min-h-9 px-3" onClick={() => setOpen(false)} aria-label="Close assistant">Close</button>
          </div>
          <AssistantChat compact />
        </div>
      )}
      {!open && (
        <button onClick={() => setOpen(true)} aria-label="Ask the assistant"
          className="press block rounded-full bg-gradient-to-r from-[#2b7de9] to-[#123f7a] p-[5px] shadow-xl"
          style={{ transition: "transform 160ms var(--ease-out)" }}>
          <span className="flex min-h-12 w-[min(80vw,340px)] items-center gap-3 rounded-full bg-card px-5 text-left text-muted">
            <svg viewBox="0 0 24 24" className="size-5 shrink-0 text-brand" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden><path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z" /></svg>
            I need a recommendation…
          </span>
        </button>
      )}
    </div>
  );
}
