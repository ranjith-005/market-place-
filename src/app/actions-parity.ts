"use server";

// Clutch-parity actions: shortlist, projects + SmartMatch, quote threads, packages, sponsorships, guided review.
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { submitReview, type FormState } from "@/app/actions";
import { aiEnabled, matchFirms } from "@/lib/ai";
import { searchProviders } from "@/lib/queries";
import { getUser } from "@/lib/supabase/server";

// Send a signed-out visitor to sign in, then back to the page they were on (taken from the Referer header).
async function loginBack(): Promise<never> {
  const h = await headers();
  let back = "/";
  try {
    const ref = new URL(h.get("referer") ?? "");
    if (ref.host === h.get("host")) back = ref.pathname + ref.search;
  } catch {}
  redirect(`/login?next=${encodeURIComponent(back)}`);
}

const str = (max: number) => z.string().trim().min(1).max(max);
const entries = (form: FormData, skip: string[] = []) =>
  Object.fromEntries([...form].filter(([k, v]) => v !== "" && !skip.includes(k)));

// ---------- shortlist ----------
export async function toggleShortlist(form: FormData) {
  const { supabase, user } = await getUser();
  if (!user) return loginBack();
  const provider_id = z.guid().parse(form.get("provider_id"));
  const { data } = await supabase.from("shortlists").select("provider_id").eq("provider_id", provider_id).maybeSingle();
  if (data) await supabase.from("shortlists").delete().eq("provider_id", provider_id).eq("user_id", user.id);
  else await supabase.from("shortlists").insert({ provider_id, user_id: user.id });
  revalidatePath("/", "layout");
}

// ---------- post a project + match firms ----------
const ProjectForm = z.object({
  title: str(140),
  category_id: z.coerce.number().int(),
  budget: z.string().max(40).optional(),
  timeline: z.string().max(40).optional(),
  description: z.string().trim().min(40).max(4000),
});

export async function createProject(_: FormState, form: FormData): Promise<FormState> {
  const { supabase, user } = await getUser();
  if (!user) return { error: "Please sign in first." };
  const parsed = ProjectForm.safeParse(entries(form));
  if (!parsed.success) return { error: "Give the project a title, a service and a brief of at least 40 characters." };
  const { data: project, error } = await supabase.from("projects").insert({ ...parsed.data, buyer_id: user.id }).select("id").single();
  if (error) return { error: error.message };
  await runMatching(project.id);
  redirect(`/projects/${project.id}`);
}

const BUDGET_CAP: Record<string, number> = { "Under $10k": 10000, "$10k–$50k": 50000, "$50k–$200k": 200000, "$200k+": 10_000_000 };

/** SmartMatch: Claude picks up to 5 firms; without an API key (or on an AI error) a transparent rules match is used. */
async function runMatching(projectId: string) {
  const { supabase } = await getUser();
  const { data: p } = await supabase.from("projects").select("*, categories(slug, name)").eq("id", projectId).single();
  if (!p) return;
  const cat = p.categories as { slug: string; name: string } | null;
  const cap = p.budget ? BUDGET_CAP[p.budget] : undefined;
  let pool = (await searchProviders({ category: cat?.slug, max_min_project: cap, sort: "rank" })).items;
  if (!pool.length) pool = (await searchProviders({ category: cat?.slug, sort: "rank" })).items;
  const candidates = pool.slice(0, 12).map((c) => ({
    id: c.id, name: c.name, tagline: c.tagline, hourly_rate: c.hourly_rate, min_project: c.min_project, team_size: c.team_size,
    hq: `${c.hq_city}, ${c.hq_country}`, services: (c.services ?? []).map((s) => `${s.focus_pct}% ${s.name}`).join(", "),
    avg_rating: Number(c.stats.avg_rating), review_count: c.stats.review_count, rank_score: Number(c.stats.rank_score),
  }));

  let rows: { provider_id: string; score: number; reason: string; source: "ai" | "rules" }[] = [];
  if (aiEnabled() && candidates.length) {
    try {
      const brief = { title: p.title, description: p.description, budget: p.budget, timeline: p.timeline, service: cat?.name ?? null };
      rows = (await matchFirms(brief, candidates)).map((m) => ({ ...m, source: "ai" as const }));
    } catch (e) {
      console.error("SmartMatch failed, using rules", e);
    }
  }
  if (!rows.length) {
    rows = candidates.slice(0, 5).map((c) => ({
      provider_id: c.id, score: Math.round(c.rank_score), source: "rules" as const,
      reason: `Scores ${c.rank_score}/100, rated ${c.avg_rating.toFixed(1)} from ${c.review_count} reviews, minimum project $${(c.min_project ?? 0).toLocaleString("en-US")}.`,
    }));
  }
  await supabase.from("project_matches").delete().eq("project_id", projectId);
  if (rows.length) await supabase.from("project_matches").insert(rows.map((r) => ({ ...r, project_id: projectId })));
}

export async function rematchProject(form: FormData) {
  const id = z.guid().parse(form.get("project_id"));
  await runMatching(id);
  revalidatePath(`/projects/${id}`);
}

export async function inviteFirms(form: FormData) {
  const { supabase } = await getUser();
  const project_id = z.guid().parse(form.get("project_id"));
  const ids = form.getAll("provider_id").map((v) => z.guid().parse(v)).slice(0, 3);
  if (ids.length) await supabase.from("project_matches").update({ invited: true }).eq("project_id", project_id).in("provider_id", ids);
  revalidatePath(`/projects/${project_id}`);
}

export async function closeProject(form: FormData) {
  const { supabase } = await getUser();
  const id = z.guid().parse(form.get("project_id"));
  await supabase.from("projects").update({ status: "closed" }).eq("id", id);
  revalidatePath(`/projects/${id}`);
}

export async function respondToProject(form: FormData) {
  const { supabase } = await getUser();
  const project_id = z.guid().parse(form.get("project_id"));
  const provider_id = z.guid().parse(form.get("provider_id"));
  const message = z.string().trim().min(10).max(3000).parse(form.get("message"));
  await supabase.from("project_responses").insert({ project_id, provider_id, message });
  revalidatePath("/dashboard");
}

// A firm's reply to a project becomes a conversation: open (or reuse) a quote thread between the buyer and that firm.
export async function messageFirmFromProject(form: FormData) {
  const { supabase, user, profile } = await getUser();
  if (!user) return loginBack();
  const project_id = z.guid().parse(form.get("project_id"));
  const provider_id = z.guid().parse(form.get("provider_id"));
  const { data: project } = await supabase.from("projects").select("title, budget, timeline, buyer_id").eq("id", project_id).maybeSingle();
  if (!project || project.buyer_id !== user.id) redirect("/dashboard/buyer");
  const subject = `About my project "${project.title}"`;
  const { data: existing } = await supabase.from("quote_requests").select("id").eq("buyer_id", user.id).eq("provider_id", provider_id).like("message", `${subject}%`).maybeSingle();
  let id = existing?.id as string | undefined;
  if (!id) {
    const { data: created, error } = await supabase.from("quote_requests").insert({
      provider_id, buyer_id: user.id,
      name: profile?.full_name || user.email || "Buyer", email: user.email ?? "",
      company: profile?.company ?? null, budget: project.budget, timeline: project.timeline,
      message: `${subject}: thanks for your reply. Let's talk here.`,
    }).select("id").single();
    if (error || !created) redirect(`/projects/${project_id}?error=thread`);
    id = created.id;
  }
  redirect(`/quotes/${id}`);
}

// ---------- quote threads ----------
export async function sendQuoteMessage(form: FormData) {
  const { supabase, user } = await getUser();
  if (!user) return loginBack();
  const quote_id = z.guid().parse(form.get("quote_id"));
  const body = z.string().trim().min(1).max(4000).parse(form.get("body"));
  await supabase.from("quote_messages").insert({ quote_id, body, sender_id: user.id });
  revalidatePath(`/quotes/${quote_id}`);
}

// ---------- packages (firm owner) ----------
export async function savePackage(form: FormData) {
  const { supabase } = await getUser();
  const provider_id = z.guid().parse(form.get("provider_id"));
  const row = z
    .object({ name: str(80), price_from: z.coerce.number().int().min(0), duration: z.string().max(40).optional(), includes: z.string().max(200).optional() })
    .parse(entries(form, ["provider_id"]));
  await supabase.from("provider_packages").insert({ ...row, provider_id });
  revalidatePath("/dashboard");
}

export async function deletePackage(form: FormData) {
  const { supabase } = await getUser();
  await supabase.from("provider_packages").delete().eq("id", z.guid().parse(form.get("id")));
  revalidatePath("/dashboard");
}

// ---------- sponsorships (admin; RLS allows admins only) ----------
export async function addSponsorship(form: FormData) {
  const { supabase } = await getUser();
  const row = z
    .object({ provider_id: z.guid(), category_id: z.coerce.number().int().optional(), tier: z.enum(["standard", "featured"]), days: z.coerce.number().int().min(1).max(365) })
    .parse(entries(form));
  const ends = new Date(Date.now() + row.days * 864e5).toISOString().slice(0, 10);
  await supabase.from("sponsorships").insert({ provider_id: row.provider_id, category_id: row.category_id ?? null, tier: row.tier, ends_on: ends });
  revalidatePath("/admin/sponsors");
}

export async function endSponsorship(form: FormData) {
  const { supabase } = await getUser();
  await supabase.from("sponsorships").delete().eq("id", z.guid().parse(form.get("id")));
  revalidatePath("/admin/sponsors");
}

// ---------- guided (chat) review: the interview's draft goes through the same checks as the form ----------
export async function submitInterviewReview(draft: Record<string, string | number | null | undefined>): Promise<FormState> {
  const form = new FormData();
  for (const [k, v] of Object.entries(draft)) if (v !== null && v !== undefined && v !== "") form.set(k, String(v));
  return submitReview(undefined, form);
}
