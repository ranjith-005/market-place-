"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Hit = { kind: "provider" | "category"; label: string; href: string };

export function SearchBox({ defaultValue = "" }: { defaultValue?: string }) {
  const [q, setQ] = useState(defaultValue);
  const [hits, setHits] = useState<Hit[]>([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (q.trim().length < 2) return;
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/suggest?q=${encodeURIComponent(q)}`, { signal: ctrl.signal })
        .then((r) => r.json())
        .then((d: Hit[]) => setHits(d))
        .catch(() => {});
    }, 150);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q]);

  const shown = q.trim().length < 2 ? [] : hits;

  return (
    <form action="/directory" className="relative flex w-full gap-2" role="search">
      <input
        name="q"
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        placeholder="Search firms or services, e.g. SEO, Flutter, cloud…"
        className="input h-12 text-base"
        autoComplete="off"
        aria-label="Search"
      />
      <button className="btn-accent h-12 px-6">Search</button>
      {open && shown.length > 0 && (
        <ul className="card absolute left-0 right-0 top-14 z-10 overflow-hidden py-1 shadow-lg">
          {shown.map((h) => (
            <li key={h.href}>
              <Link href={h.href} className="flex min-h-11 items-center justify-between px-4 text-sm hover:bg-paper focus-visible:bg-paper">
                <span>{h.label}</span>
                <span className="text-muted">{h.kind === "category" ? "Service" : "Firm"}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}
