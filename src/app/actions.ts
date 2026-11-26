"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient, getUser } from "@/lib/supabase/server";

export type FormState = { ok?: boolean; error?: string } | undefined;

const str = (max: number) => z.string().trim().min(1).max(max);

// ---------- quote request (no account required) ----------
const Quote = z.object({
  provider_id: z.guid(),
  name: str(120),
  email: z.email().max(200),
  company: z.string().trim().max(120).optional(),
  budget: z.string().max(40).optional(),
  timeline: z.string().max(40).optional(),
  message: str(4000),
});

export async function requestQuote(_: FormState, form: FormData): Promise<FormState> {
  const parsed = Quote.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: "Please fill in your name, a valid email and a message." };
  const { supabase, user } = await getUser();
  const { error } = await supabase.from("quote_requests").insert({ ...parsed.data, buyer_id: user?.id ?? null });
  if (error) return { error: "Could not send your request. Please try again." };
  return { ok: true };
}

// ---------- review submission ----------
const rating = z.coerce.number().int().min(1).max(5);
const Review = z.object({
  provider_id: z.guid(),
  slug: z.string(),
  reviewer_name: str(120),
  reviewer_title: z.string().trim().max(120).optional(),
  reviewer_company: str(160),
  project_title: str(160),
  project_budget: z.coerce.number().int().min(0).max(100_000_000).optional(),
  project_months: z.coerce.number().int().min(1).max(120).optional(),
  rating_quality: rating,
  rating_schedule: rating,
  rating_cost: rating,
  rating_refer: rating,
  background: z.string().trim().min(40).max(4000),
  outcome: z.string().trim().min(40).max(4000),
  portfolio_item_id: z.guid().optional(),
});

export async function submitReview(_: FormState, form: FormData): Promise<FormState> {
  const { supabase, user } = await getUser();
  if (!user) return { error: "Please sign in first." };
  const raw = Object.fromEntries([...form].filter(([, v]) => v !== ""));
  const parsed = Review.safeParse(raw);
  if (!parsed.success) {
    return { error: "Check the form: all ratings are required, and both write-ups need at least 40 characters." };
  }
  const { slug, ...row } = parsed.data;
  const { error } = await supabase.from("reviews").insert({ ...row, reviewer_id: user.id });
  if (error) {
    if (error.code === "23505") return { error: "Your company has already reviewed this firm." };
    return { error: "This review could not be submitted. You can't review a firm you manage." };
  }
  redirect(`/provider/${slug}?reviewed=1`);
}

// ---------- admin moderation ----------
export async function moderateReview(form: FormData) {
  const id = z.guid().parse(form.get("id"));
  const action = z.enum(["publish", "verify", "reject"]).parse(form.get("action"));
  const supabase = await createClient();
  const patch =
    action === "reject" ? { status: "rejected" as const } :
    action === "verify" ? { status: "published" as const, verified: true } :
    { status: "published" as const };
  await supabase.from("reviews").update(patch).eq("id", id);
  revalidatePath("/admin/reviews");
}

// ---------- provider owner ----------
const ProviderForm = z.object({
  name: str(120),
  tagline: z.string().trim().max(160).optional(),
  description: z.string().trim().max(4000).optional(),
  website: z.url().max(300).optional(),
  hq_city: z.string().trim().max(80).optional(),
  hq_country: z.string().trim().max(80).optional(),
  team_size: z.enum(["2-9", "10-49", "50-249", "250-999", "1000+"]),
  hourly_rate: z.enum(["<25", "25-49", "50-99", "100-149", "150-199", "200+"]),
  min_project: z.coerce.number().int().min(0).max(10_000_000),
  founded: z.coerce.number().int().min(1900).max(2100).optional(),
  category_id: z.coerce.number().int(),
});

const slugify = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 60);

export async function saveProvider(_: FormState, form: FormData): Promise<FormState> {
  const { supabase, user } = await getUser();
  if (!user) return { error: "Please sign in first." };
  const raw = Object.fromEntries([...form].filter(([, v]) => v !== ""));
  const parsed = ProviderForm.safeParse(raw);
  if (!parsed.success) return { error: "Check the required fields (name, team size, rate, minimum project, service)." };
  const { category_id, ...fields } = parsed.data;
  const existingId = form.get("id")?.toString();

  let id = existingId;
  if (existingId) {
    const { error } = await supabase.from("providers").update(fields).eq("id", existingId).eq("owner_id", user.id);
    if (error) return { error: error.message };
  } else {
    const slug = `${slugify(fields.name)}-${Math.random().toString(36).slice(2, 6)}`;
    const { data, error } = await supabase
      .from("providers")
      .insert({ ...fields, slug, owner_id: user.id })
      .select("id")
      .single();
    if (error) return { error: error.message };
    id = data.id;
  }
  await supabase.from("provider_services").delete().eq("provider_id", id!);
  await supabase.from("provider_services").insert({ provider_id: id!, category_id, focus_pct: 100 });
  revalidatePath("/dashboard");
  redirect("/dashboard?saved=1");
}

export async function respondToReview(form: FormData) {
  const supabase = await createClient();
  const review = z.guid().parse(form.get("review"));
  const response = z.string().trim().min(1).max(2000).parse(form.get("response"));
  await supabase.rpc("respond_to_review", { review, response });
  revalidatePath("/dashboard");
}

// ---------- auth ----------
export async function signIn(_: FormState, form: FormData): Promise<FormState> {
  const email = z.email().safeParse(form.get("email"));
  const password = z.string().min(8).safeParse(form.get("password"));
  if (!email.success || !password.success) return { error: "Enter an email and a password of 8+ characters." };
  const supabase = await createClient();
  const mode = form.get("mode");
  const next = form.get("next")?.toString() || "/dashboard";
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
  const { error } =
    mode === "signup"
      ? await supabase.auth.signUp({
          email: email.data,
          password: password.data,
          options: { data: { full_name: form.get("full_name")?.toString() || undefined } },
        })
      : await supabase.auth.signInWithPassword({ email: email.data, password: password.data });
  if (error) return { error: error.message };
  redirect(safeNext);
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
