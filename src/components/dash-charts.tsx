// Small server-rendered SVG charts for the firm dashboard. Brand colour on the dark surface; values in <title> for hover.

export function HealthRing({ pct }: { pct: number }) {
  const c = 2 * Math.PI * 34;
  return (
    <svg viewBox="0 0 80 80" className="size-24 shrink-0" role="img" aria-label={`Profile health ${pct}%`}>
      <circle cx="40" cy="40" r="34" fill="none" stroke="var(--surface)" strokeWidth="8" />
      <circle cx="40" cy="40" r="34" fill="none" stroke="var(--brand)" strokeWidth="8" strokeLinecap="round"
        strokeDasharray={`${(pct / 100) * c} ${c}`} transform="rotate(-90 40 40)" />
      <text x="40" y="40" textAnchor="middle" dominantBaseline="central" fontSize="18" fill="var(--ink)">{pct}%</text>
    </svg>
  );
}

export function DayBars({ days, label }: { days: { day: string; value: number }[]; label: string }) {
  const max = Math.max(1, ...days.map((d) => d.value));
  const w = 600, h = 160, bw = w / Math.max(1, days.length);
  const total = days.reduce((a, d) => a + d.value, 0);
  return (
    <svg viewBox={`0 0 ${w} ${h + 22}`} className="w-full" role="img" aria-label={`${label}: ${total}`}>
      {[0, 0.5, 1].map((t) => (
        <g key={t}>
          <line x1="0" x2={w} y1={h - t * h} y2={h - t * h} stroke="var(--line)" />
          <text x="0" y={h - t * h - 4} fontSize="10" fill="var(--muted)">{Math.round(t * max)}</text>
        </g>
      ))}
      {days.map((d, i) => (
        <rect key={d.day} x={i * bw + 1} width={Math.max(1, bw - 2)} y={h - (d.value / max) * h} height={(d.value / max) * h} rx="1.5" fill="var(--brand)" opacity={d.value ? 0.9 : 0}>
          <title>{`${d.day}: ${d.value}`}</title>
        </rect>
      ))}
      {days.length > 0 && [0, Math.floor(days.length / 2), days.length - 1].map((i) => (
        <text key={i} x={i * bw + bw / 2} y={h + 16} fontSize="10" fill="var(--muted)" textAnchor={i === 0 ? "start" : i === days.length - 1 ? "end" : "middle"}>
          {new Date(days[i].day).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
        </text>
      ))}
    </svg>
  );
}

export function BarList({ rows, empty }: { rows: { label: string; value: number }[]; empty: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  if (!rows.length) return <p className="text-sm text-muted">{empty}</p>;
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r.label}>
          <div className="flex justify-between text-sm"><span>{r.label}</span><span className="tabular-nums text-muted">{r.value}</span></div>
          <div className="mt-1 h-2 rounded-full bg-surface">
            <div className="h-2 origin-left rounded-full bg-brand" style={{ transform: `scaleX(${r.value / max})` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function Stat({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div className="card p-4">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-1 font-display text-3xl tabular-nums">{value}</p>
      {sub && <p className="mt-1 text-xs text-muted">{sub}</p>}
    </div>
  );
}

export function PageHead({ title, intro, children }: { title: string; intro?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        <h1 className="font-display text-4xl">{title}</h1>
        {intro && <p className="mt-2 text-muted">{intro}</p>}
      </div>
      {children}
    </div>
  );
}

export function dayRange(n: number, rows: { day: string; value: number }[], isoDaysAgo: (d: number) => string) {
  const m = new Map(rows.map((r) => [r.day, r.value]));
  return Array.from({ length: n }, (_, i) => { const day = isoDaysAgo(n - 1 - i); return { day, value: m.get(day) ?? 0 }; });
}
