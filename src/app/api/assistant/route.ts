import Anthropic from "@anthropic-ai/sdk";
import { betaZodTool } from "@anthropic-ai/sdk/helpers/beta/zod";
import { NextResponse } from "next/server";
import { z } from "zod";
import { MODEL, ai, aiEnabled } from "@/lib/ai";
import { getProvider, searchProviders } from "@/lib/queries";
import { createClient } from "@/lib/supabase/server";

const Body = z.object({
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().min(1).max(2000) }))
    .min(1)
    .max(20),
});

const SYSTEM =
  "You are the Vettd assistant. Vettd is a directory of B2B service firms ranked by checked client reviews. " +
  "Help buyers find and compare firms. Always use the tools to look up firms; never invent firms, ratings, prices or reviews. " +
  "When you name a firm, link it as [Name](/provider/slug). Keep answers short: a sentence or two, then a list of at most 5 firms " +
  "with rating, hourly rate and minimum project. Sponsored placement does not affect rankings; never recommend a firm because it is sponsored. " +
  "If asked something unrelated to finding service firms, say briefly what you can help with.";

const STOP = new Set(["and", "the", "for", "app", "apps", "services", "service", "development", "design", "agency", "agencies"]);
const COUNTRIES = ["india", "united states", "usa", "united kingdom", "uk", "germany", "canada", "australia", "poland", "ukraine", "brazil", "mexico", "spain", "france", "netherlands", "singapore", "philippines", "argentina", "portugal", "romania"];

// Without an API key: read the question with simple rules and answer from the live directory.
async function basicAnswer(text: string, cats: { slug: string; name: string }[]) {
  const t = text.toLowerCase();
  let best: { slug: string; name: string; hits: number } | null = null;
  for (const c of cats) {
    const words = `${c.name} ${c.slug.replace(/-/g, " ")}`.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !STOP.has(w));
    const hits = words.filter((w) => t.includes(w)).length + (t.includes(c.name.toLowerCase()) ? 3 : 0);
    if (hits > 0 && (!best || hits > best.hits)) best = { ...c, hits };
  }
  const rate = t.match(/\$\s?(\d+)\s*(?:an|per|\/)\s*h/);
  const budget = t.replace(/\$\s?\d+\s*(?:an|per|\/)\s*h\w*/g, "").match(/\$\s?(\d+(?:\.\d+)?)\s*(k|m)?/);
  const max_min_project = budget ? Math.round(Number(budget[1]) * (budget[2] === "k" ? 1e3 : budget[2] === "m" ? 1e6 : 1)) : undefined;
  const country = COUNTRIES.find((c) => new RegExp(`\\b${c}\\b`).test(t));
  const sort = /best|top|highest|rated/.test(t) ? "rating" : /most review|popular/.test(t) ? "reviews" : "rank";
  const r = await searchProviders({
    category: best?.slug,
    country: country === "usa" ? "United States" : country === "uk" ? "United Kingdom" : country?.replace(/\b\w/g, (m) => m.toUpperCase()),
    max_min_project,
    sort,
  });
  let items = r.items;
  if (rate) {
    const cap = Number(rate[1]);
    items = items.filter((p) => { const lo = Number(String(p.hourly_rate ?? "").match(/\d+/)?.[0]); return !lo || lo <= cap; });
  }
  const bits = [best && best.name, country && `in ${country.toUpperCase().length <= 3 ? country.toUpperCase() : country.replace(/\b\w/g, (m) => m.toUpperCase())}`,
    max_min_project && `minimum project up to $${max_min_project.toLocaleString()}`, rate && `rate from $${rate[1]}/hr or less`].filter(Boolean);
  if (!items.length) return `I couldn't find firms for ${bits.join(", ") || "that"}. Try a wider budget or another service.`;
  const list = items.slice(0, 5).map((p) =>
    `• [${p.name}](/provider/${p.slug}): ${p.stats.avg_rating ?? "–"}★ from ${p.stats.review_count} reviews · ${p.hourly_rate ? `$${p.hourly_rate}/hr` : "rate n/a"} · min $${(p.min_project ?? 0).toLocaleString()} · ${p.hq_city}, ${p.hq_country}`);
  return `${bits.length ? `Top matches for ${bits.join(", ")}` : "Top-ranked firms"}:\n${list.join("\n")}\n\n(Basic search mode. Add an Anthropic API key for full answers.)`;
}

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Bad request" }, { status: 400 });

  const supabase = await createClient();
  const { data: cats } = await supabase.from("categories").select("slug, name");

  if (!aiEnabled()) {
    const last = parsed.data.messages.filter((m) => m.role === "user").at(-1)!.content;
    return NextResponse.json({ reply: await basicAnswer(last, cats ?? []) });
  }

  const search = betaZodTool({
    name: "search_firms",
    description:
      "Search the Vettd directory. Returns ranked firms with rating, review count, hourly rate, minimum project, location and services.",
    inputSchema: z.object({
      query: z.string().optional().describe("Words in the firm name or tagline"),
      category: z.string().optional().describe(`Service slug, one of: ${(cats ?? []).map((c) => c.slug).join(", ")}`),
      country: z.string().optional(),
      max_min_project: z.number().int().optional().describe("Buyer budget in USD: firms whose minimum project is at most this"),
      min_rating: z.number().optional(),
      sort: z.enum(["rank", "rating", "reviews"]).optional(),
    }),
    run: async (input) => {
      const r = await searchProviders({ q: input.query, category: input.category, country: input.country,
        max_min_project: input.max_min_project, min_rating: input.min_rating, sort: input.sort });
      return JSON.stringify({
        total: r.total,
        firms: r.items.slice(0, 8).map((p) => ({ name: p.name, slug: p.slug, rating: p.stats.avg_rating, reviews: p.stats.review_count,
          score: p.stats.rank_score, rate: p.hourly_rate, min_project: p.min_project, hq: `${p.hq_city}, ${p.hq_country}`,
          services: p.services?.map((s) => `${s.focus_pct}% ${s.name}`).join(", ") })),
      });
    },
  });

  const details = betaZodTool({
    name: "get_firm",
    description: "Get one firm's profile and its three most recent published reviews, by slug.",
    inputSchema: z.object({ slug: z.string() }),
    run: async ({ slug }) => {
      const d = await getProvider(slug);
      if (!d) return "No firm with that slug.";
      return JSON.stringify({ name: d.provider.name, description: d.provider.description, rate: d.provider.hourly_rate,
        min_project: d.provider.min_project, team: d.provider.team_size, stats: d.stats,
        reviews: d.reviews.slice(0, 3).map((r) => ({ overall: r.overall, outcome: r.outcome, verified: r.verified })) });
    },
  });

  try {
    const final = await ai().beta.messages.toolRunner({
      model: MODEL,
      max_tokens: 4000,
      max_iterations: 6,
      output_config: { effort: "low" },
      system: SYSTEM,
      tools: [search, details],
      messages: parsed.data.messages as Anthropic.Beta.BetaMessageParam[],
    });
    if (final.stop_reason === "refusal") return NextResponse.json({ reply: "Sorry, I can't help with that one." });
    const reply = final.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("\n").trim();
    return NextResponse.json({ reply: reply || "I couldn't find an answer. Try naming a service or a budget." });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return NextResponse.json({ reply: "Too many requests right now. Try again in a minute." });
    if (e instanceof Anthropic.AuthenticationError) return NextResponse.json({ reply: "The AI key is invalid. Check ANTHROPIC_API_KEY." });
    console.error(e);
    return NextResponse.json({ reply: "Something went wrong reaching the assistant." }, { status: 502 });
  }
}
