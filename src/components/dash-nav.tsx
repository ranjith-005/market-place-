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
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted">{g.group}</p>
          <ul className="mt-2 flex gap-1 lg:block lg:space-y-0.5">
            {g.items.map((it) => {
              const active = it.href === path;
              return (
                <li key={it.href} className={it.sub ? "lg:ml-4 lg:border-l lg:border-line lg:pl-2" : undefined}>
                  <Link href={it.href} aria-current={active ? "page" : undefined}
                    className={`flex min-h-10 items-center justify-between gap-3 whitespace-nowrap rounded-lg px-3 text-sm transition-colors ${active ? "bg-surface text-ink" : "text-muted hover:bg-surface hover:text-ink"}`}>
                    <span className="flex items-center gap-2">
                      {active && <span className="h-4 w-0.5 rounded bg-brand" aria-hidden />}
                      {it.label}
                      {it.tag && <span className="rounded bg-head px-1.5 text-[10px] font-semibold text-head-ink">{it.tag}</span>}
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
