"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type NavGroup = { group: string; items: { href: string; label: string; n?: number; sub?: boolean; tag?: string }[] };

export function DashNav({ groups }: { groups: NavGroup[] }) {
  const path = usePathname();
  return (
    <nav aria-label="Dashboard" className="mt-6 flex gap-6 overflow-x-auto pb-2 lg:block lg:space-y-6 lg:overflow-visible">
      {groups.map((g) => (
        <div key={g.group} className="shrink-0">
          <p className="px-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-white/45">{g.group}</p>
          <ul className="mt-2 flex gap-1 lg:block lg:space-y-0.5">
            {g.items.map((it) => {
              const active = it.href === path;
              return (
                <li key={it.href} className={it.sub ? "lg:ml-4 lg:border-l lg:border-white/15 lg:pl-2" : undefined}>
                  <Link href={it.href} aria-current={active ? "page" : undefined}
                    className={`flex min-h-10 items-center justify-between gap-3 whitespace-nowrap rounded-lg px-3 text-sm transition-colors ${active ? "bg-white/10 font-medium text-white" : "text-white/70 hover:bg-white/5 hover:text-white"}`}>
                    <span className="flex items-center gap-2">
                      {active && <span className="h-4 w-0.5 rounded bg-sky-400" aria-hidden />}
                      {it.label}
                      {it.tag && <span className="rounded bg-white/15 px-1.5 text-[10px] font-semibold text-white">{it.tag}</span>}
                    </span>
                    {it.n ? <span className="rounded-full bg-brand px-2 text-xs font-medium text-brand-ink tabular-nums">{it.n}</span> : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
