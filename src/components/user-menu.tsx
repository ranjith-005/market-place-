"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { signOut } from "@/app/actions";

const P = {
  grid: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  spark: "M12 3l1.8 4.7 4.7 1.8-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8zM19 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z",
  chart: "M4 20V10M9 20V6M14 20v-8M19 20V4",
  layers: "M12 3l9 5-9 5-9-5zM3 13l9 5 9-5",
  star: "M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z",
  team: "M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 20a6 6 0 0 1 12 0M17 11a2.5 2.5 0 1 0 0-5M21 20a5 5 0 0 0-4-4.9",
  bookmark: "M6 3h12v18l-6-4-6 4z",
  chat: "M4 4h16v12H8l-4 4zM8 9h8M8 12h5",
  thumb: "M7 11v9H4v-9zM7 11l4-7a2 2 0 0 1 2 2v4h5a2 2 0 0 1 2 2.3l-1.2 6A2 2 0 0 1 16.8 20H7",
  person: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0",
  plus: "M12 5v14M5 12h14",
};
const I = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>;

type Item = { href: string; label: string; icon: string; tag?: string };

export function UserMenu({ name, hasFirm, firmSlug }: { name: string; hasFirm: boolean; firmSlug?: string }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);

  // close on link click, outside click and Escape; focus returns to the trigger
  useEffect(() => {
    if (!open) return;
    const click = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); btn.current?.focus(); } };
    document.addEventListener("mousedown", click);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("mousedown", click); document.removeEventListener("keydown", key); };
  }, [open]);

  // Two groups, each item once: what you buy, then (owners only) your firm.
  const buyer: Item[] = [
    { href: "/dashboard/buyer", label: "Buyer dashboard", icon: P.grid },
    { href: "/messages", label: "Inbox", icon: P.chat },
    { href: "/shortlist", label: "Shortlist", icon: P.bookmark },
    { href: "/get-a-quote", label: "Post a project", icon: P.thumb },
    { href: "/directory?review=1", label: "Write a review", icon: P.star },
  ];
  const vendor: Item[] = hasFirm
    ? [
        { href: "/dashboard", label: "Firm dashboard", icon: P.grid },
        { href: "/dashboard/profile", label: "Edit firm profile", icon: P.team },
        { href: "/dashboard/projects", label: "Case studies", icon: P.layers },
        { href: "/dashboard/reviews", label: "Reviews", icon: P.star },
        { href: "/dashboard/analytics", label: "Performance", icon: P.chart },
      ]
    : [{ href: "/list-your-firm", label: "List your firm", icon: P.plus }];
  const row = (it: Item) => (
    <li key={it.href}>
      <Link href={it.href} role="menuitem" onClick={() => setOpen(false)} className="flex min-h-11 items-center gap-4 rounded-lg px-3 text-[15px] text-ink hover:bg-surface focus-visible:bg-surface">
        <I d={it.icon} />{it.label}
        {it.tag && <span className="rounded-md bg-head px-2 py-0.5 text-[11px] font-semibold text-head-ink">{it.tag}</span>}
      </Link>
    </li>
  );

  return (
    <div ref={box} className="relative">
      <button ref={btn} type="button" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}
        className="inline-flex min-h-9 items-center gap-2 px-2 underline-offset-4 hover:underline">
        <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden><circle cx="12" cy="12" r="9" /><circle cx="12" cy="10" r="3" /><path d="M6.5 18.5a6.5 6.5 0 0 1 11 0" /></svg>
        Me
      </button>
      {open && (
        <div role="menu" aria-label="Account menu"
          className="absolute right-0 top-full z-40 mt-2 max-h-[calc(100dvh-4rem)] w-[min(92vw,360px)] origin-top-right overflow-y-auto rounded-xl border border-line bg-card p-3 text-ink shadow-2xl"
          style={{ animation: "menu-in 160ms var(--ease-out)" }}>
          <div className="flex items-center justify-between gap-3 px-3 pb-2 pt-1">
            <span className="flex min-w-0 items-center gap-3 font-semibold"><I d={P.person} /><span className="truncate">{name}</span></span>
            <button type="button" aria-label="Close menu" onClick={() => setOpen(false)} className="grid size-9 place-items-center rounded-full text-xl hover:bg-surface">×</button>
          </div>
          <p className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-muted">Buying</p>
          <ul className="space-y-0.5">{buyer.map(row)}</ul>
          <hr className="my-2 border-line" />
          <p className="px-3 pb-1 text-xs font-semibold uppercase tracking-wide text-muted">{hasFirm ? "Your firm" : "Selling"}</p>
          <ul className="space-y-0.5">{vendor.map(row)}</ul>
          {hasFirm && firmSlug && <p className="px-3 pb-1 text-xs text-muted"><Link href={`/provider/${firmSlug}`} onClick={() => setOpen(false)} className="underline">View public profile</Link></p>}
          <hr className="my-2 border-line" />
          <ul className="space-y-0.5">{row({ href: "/account", label: "Account settings", icon: P.person })}</ul>
          <form action={signOut}><button role="menuitem" className="flex min-h-11 w-full items-center rounded-lg px-3 text-left text-[15px] hover:bg-surface">Log out</button></form>
        </div>
      )}
    </div>
  );
}
