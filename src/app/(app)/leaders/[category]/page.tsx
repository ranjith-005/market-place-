import Link from "next/link";
import { notFound } from "next/navigation";
import { getCategories, searchProviders } from "@/lib/queries";

export async function generateMetadata({ params }: PageProps<"/leaders/[category]">) {
  const { category } = await params;
  const c = (await getCategories()).find((x) => x.slug === category);
  return { title: c ? `${c.name} leaders matrix` : "Leaders matrix" };
}

// The matrix: x = how much of a firm's work is in this service (focus), y = Vettd score (ability to deliver).
// Quadrant lines sit at the medians of the plotted firms, so the split is relative to this field.
export default async function Leaders({ params }: PageProps<"/leaders/[category]">) {
  const { category } = await params;
  const cats = await getCategories();
  const cat = cats.find((c) => c.slug === category);
  if (!cat) notFound();
  const childIds = new Set(cats.filter((c) => c.id === cat.id || c.parent_id === cat.id).map((c) => c.name));
  const items = (await searchProviders({ category, sort: "rank" })).items.slice(0, 15);
  const pts = items.map((p) => ({
    p,
    x: (p.services ?? []).filter((s) => childIds.has(s.name)).reduce((a, s) => a + s.focus_pct, 0),
    y: Number(p.stats.rank_score),
  }));
  const med = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : 0; };
  const mx = med(pts.map((d) => d.x)), my = med(pts.map((d) => d.y));
  const yMin = Math.min(...pts.map((d) => d.y), my) - 4, yMax = Math.max(...pts.map((d) => d.y), my) + 4;
  const W = 720, H = 460, P = 48;
  const sx = (x: number) => P + (x / 100) * (W - 2 * P);
  const sy = (y: number) => H - P - ((y - yMin) / (yMax - yMin || 1)) * (H - 2 * P);
  const quadrant = (d: { x: number; y: number }) =>
    d.y >= my ? (d.x >= mx ? "Market leader" : "Proven leader") : d.x >= mx ? "Niche leader" : "Emerging leader";

  return (
    <div>
      <nav className="text-sm text-muted"><Link href={`/directory/${cat.slug}`}>{cat.name}</Link> / Leaders matrix</nav>
      <h1 className="mt-2 font-display text-3xl">{cat.name} leaders matrix</h1>
      <p className="mt-1 max-w-2xl text-muted">
        The top {pts.length} firms by Vettd score. Across: how much of the firm&apos;s work is {cat.name.toLowerCase()}. Up: its score
        from checked reviews. Lines sit at the middle of this group. Sponsorship has no effect on this chart.
      </p>

      {pts.length === 0 ? (
        <p className="card mt-6 p-8 text-muted">No ranked firms in this service yet.</p>
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_300px]">
          <figure className="card overflow-x-auto p-4">
            <svg viewBox={`0 0 ${W} ${H}`} className="w-full min-w-[520px]" role="img" aria-label={`Leaders matrix for ${cat.name}`}>
              <rect x={P} y={P} width={W - 2 * P} height={H - 2 * P} fill="none" stroke="var(--line)" />
              <line x1={sx(mx)} x2={sx(mx)} y1={P} y2={H - P} stroke="var(--line)" strokeDasharray="4 4" />
              <line x1={P} x2={W - P} y1={sy(my)} y2={sy(my)} stroke="var(--line)" strokeDasharray="4 4" />
              {[["Proven leaders", P + 8, P + 18], ["Market leaders", W - P - 8, P + 18], ["Emerging leaders", P + 8, H - P - 10], ["Niche leaders", W - P - 8, H - P - 10]].map(([t, x, y], i) => (
                <text key={t as string} x={x} y={y} fill="var(--muted)" fontSize="12" textAnchor={i % 2 ? "end" : "start"}>{t}</text>
              ))}
              <text x={W / 2} y={H - 12} fill="var(--muted)" fontSize="12" textAnchor="middle">Focus on {cat.name} (%)</text>
              <text x={14} y={H / 2} fill="var(--muted)" fontSize="12" textAnchor="middle" transform={`rotate(-90 14 ${H / 2})`}>Vettd score</text>
              {pts.map((d, i) => (
                <a key={d.p.id} href={`/provider/${d.p.slug}`}>
                  <circle cx={sx(d.x)} cy={sy(d.y)} r="7" fill="var(--brand)" stroke="var(--paper)" strokeWidth="2">
                    <title>{`${d.p.name}: ${d.x}% focus, score ${d.y}`}</title>
                  </circle>
                  <text x={sx(d.x) + 10} y={sy(d.y) + 4} fill="var(--ink)" fontSize="11">{i + 1}</text>
                </a>
              ))}
            </svg>
          </figure>
          <ol className="space-y-2 text-sm">
            {pts.map((d, i) => (
              <li key={d.p.id} className="card flex items-center gap-3 p-3">
                <span className="w-5 text-muted">{i + 1}</span>
                <span className="min-w-0 flex-1">
                  <Link href={`/provider/${d.p.slug}`} className="font-medium hover:text-brand">{d.p.name}</Link>
                  <span className="block text-xs text-muted">{quadrant(d)} · {d.x}% focus · score {d.y}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}
