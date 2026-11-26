export function Stars({ value, size = "sm" }: { value: number; size?: "sm" | "lg" }) {
  const pct = Math.max(0, Math.min(100, (value / 5) * 100));
  return (
    <span
      className={`relative inline-block leading-none ${size === "lg" ? "text-xl" : "text-sm"}`}
      aria-label={`${value} out of 5`}
    >
      <span className="text-line">★★★★★</span>
      <span className="absolute inset-0 overflow-hidden text-accent" style={{ width: `${pct}%` }}>
        ★★★★★
      </span>
    </span>
  );
}

export function TierBadge({ tier }: { tier: "none" | "verified" | "premier" }) {
  if (tier === "none") return null;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${
        tier === "premier" ? "bg-brand text-brand-ink" : "bg-good/10 text-good"
      }`}
      title={tier === "premier" ? "Business checks passed, 3+ verified reviews" : "Business registration checked"}
    >
      ✓ {tier === "premier" ? "Premier verified" : "Verified"}
    </span>
  );
}

const PALETTE = ["#1b6a89", "#5ccb95", "#7fb8cc", "#17313b"];

export function FocusBar({ services }: { services: { name: string; focus_pct: number }[] }) {
  return (
    <div>
      <div className="flex h-2 overflow-hidden rounded-full bg-paper">
        {services.map((s, i) => (
          <span key={s.name} style={{ width: `${s.focus_pct}%`, background: PALETTE[i % 4] }} />
        ))}
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted">
        {services.map((s, i) => (
          <li key={s.name} className="flex items-center gap-1">
            <span className="size-2 rounded-full" style={{ background: PALETTE[i % 4] }} />
            {s.focus_pct}% {s.name}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function money(n: number | null) {
  if (n == null) return "—";
  return n >= 1000 ? `$${Math.round(n / 1000)}k` : `$${n}`;
}
