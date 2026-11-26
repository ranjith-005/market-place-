"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getUser } from "@/lib/supabase/server";

const opt = (max: number) => z.string().trim().max(max).optional().transform((v) => v || null);

async function ownFirm() {
  const { supabase, user } = await getUser();
  if (!user) throw new Error("Sign in first.");
  const { data: firm } = await supabase.from("providers").select("id, slug").eq("owner_id", user.id).maybeSingle();
  if (!firm) throw new Error("No firm.");
  return { supabase, firm };
}

const Portfolio = z.object({ title: z.string().trim().min(2).max(140), client_name: opt(120), summary: opt(1000), budget: z.coerce.number().int().min(0).optional() });
export async function savePortfolio(form: FormData) {
  const { supabase, firm } = await ownFirm();
  const d = Portfolio.parse(Object.fromEntries([...form].filter(([, v]) => v !== "")));
  await supabase.from("portfolio_items").insert({ ...d, provider_id: firm.id });
  revalidatePath("/dashboard/portfolio");
  revalidatePath(`/provider/${firm.slug}`);
}

const month = z.string().regex(/^\d{4}-\d{2}$/).optional().or(z.literal("").transform(() => undefined));
const Project = z.object({
  client_name: z.string().trim().min(1, "Add the client company.").max(120),
  client_website: z.string().trim().max(300).optional().transform((v) => v || null).refine((v) => !v || /^https?:\/\/\S+$/.test(v), "The client website must start with http:// or https://"),
  title: z.string().trim().max(140).optional(),
  started: month, ended: month, ongoing: z.boolean().default(false),
  budget: z.number().int().min(0).nullable().optional(),
  client_industry: opt(80), client_size: opt(40),
  service_ids: z.array(z.number().int()).min(1, "Pick at least one service line.").max(5, "Pick up to 5 service lines."),
  focus_areas: z.array(z.string().trim().min(1).max(60)).max(5).default([]),
  background: z.string().trim().min(20, "Describe the client background in at least 20 characters.").max(1500),
  challenge: z.string().trim().min(20, "Describe the challenge in at least 20 characters.").max(1500),
  solution: z.string().trim().min(20, "Describe the solution in at least 20 characters.").max(1500),
  results: z.string().trim().max(1500).optional(),
  privacy: z.enum(["keep", "hide_client", "hide_client_cost"]),
  source: z.enum(["manual", "url", "document"]),
  show_on_profile: z.boolean().default(true),
  images: z.array(z.string().regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/, "Images must be JPEG, PNG or WebP.").max(400_000, "Each image must be under 300 KB after resizing.")).max(5, "Up to 5 images.").default([]),
});
export type ProjectInput = z.input<typeof Project>;

export async function saveProject(input: ProjectInput): Promise<{ error?: string; id?: string }> {
  const { supabase, firm } = await ownFirm();
  const parsed = Project.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the form." };
  const d = parsed.data;
  if (d.started && d.ended && !d.ongoing && d.ended < d.started) return { error: "The project can't finish before it started." };
  const { data, error } = await supabase.from("portfolio_items").insert({
    provider_id: firm.id,
    title: d.title || `Project for ${d.client_name}`,
    client_name: d.client_name, client_website: d.client_website, client_industry: d.client_industry, client_size: d.client_size,
    budget: d.budget ?? null, category_id: d.service_ids[0], service_ids: d.service_ids, focus_areas: d.focus_areas,
    started_on: d.started ? `${d.started}-01` : null, ended_on: d.ongoing || !d.ended ? null : `${d.ended}-01`,
    background: d.background, challenge: d.challenge, solution: d.solution, outcome: d.results || null,
    summary: d.solution.slice(0, 1000), privacy: d.privacy, source: d.source, show_on_profile: d.show_on_profile, images: d.images,
  }).select("id").single();
  if (error) return { error: error.message };
  revalidatePath("/dashboard", "layout");
  revalidatePath(`/provider/${firm.slug}`);
  return { id: data.id };
}
export async function toggleProjectShown(form: FormData) {
  const { supabase, firm } = await ownFirm();
  const id = z.guid().parse(form.get("id"));
  await supabase.from("portfolio_items").update({ show_on_profile: form.get("show") === "1" }).eq("id", id).eq("provider_id", firm.id);
  revalidatePath("/dashboard", "layout");
  revalidatePath(`/provider/${firm.slug}`);
}

const Award = z.object({ title: z.string().trim().min(2).max(140), issuer: opt(120), year: z.coerce.number().int().min(1950).max(2100).optional(), url: opt(300) });
export async function saveAward(form: FormData) {
  const { supabase, firm } = await ownFirm();
  const d = Award.parse(Object.fromEntries([...form].filter(([, v]) => v !== "")));
  await supabase.from("provider_awards").insert({ ...d, provider_id: firm.id });
  revalidatePath("/dashboard/recognition");
  revalidatePath(`/provider/${firm.slug}`);
}

const Member = z.object({ name: z.string().trim().min(2).max(120), title: opt(120), email: z.email().max(200).optional().or(z.literal("").transform(() => undefined)), role: z.enum(["admin", "editor", "viewer"]) });
export async function saveMember(form: FormData) {
  const { supabase, firm } = await ownFirm();
  const d = Member.parse(Object.fromEntries(form));
  await supabase.from("provider_team").insert({ ...d, provider_id: firm.id });
  revalidatePath("/dashboard/team");
}

export async function archiveInquiry(form: FormData) {
  const { supabase } = await ownFirm();
  const project = z.guid().parse(form.get("project_id"));
  await supabase.rpc("set_match_archived", { p_project: project, p_archived: form.get("archive") === "1" });
  revalidatePath("/dashboard", "layout");
}

const Me = z.object({ full_name: z.string().trim().min(1).max(120), job_title: opt(120), company: opt(120) });
export async function updateMyProfile(form: FormData) {
  const { supabase, user } = await getUser();
  if (!user) redirect("/login?next=/account");
  const d = Me.parse(Object.fromEntries(form));
  await supabase.from("profiles").update(d).eq("id", user.id);
  revalidatePath("/", "layout");
  redirect("/account?saved=1");
}

const TABLES ={ portfolio: "portfolio_items", award: "provider_awards", member: "provider_team" } as const;
export async function deleteItem(form: FormData) {
  const { supabase, firm } = await ownFirm();
  const kind = z.enum(["portfolio", "award", "member"]).parse(form.get("kind"));
  const id = z.guid().parse(form.get("id"));
  await supabase.from(TABLES[kind]).delete().eq("id", id).eq("provider_id", firm.id);
  revalidatePath("/dashboard", "layout");
  revalidatePath(`/provider/${firm.slug}`);
}
