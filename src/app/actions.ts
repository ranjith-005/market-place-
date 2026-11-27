"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient, getUser } from "@/lib/supabase/server";

export type FormState = { ok?: boolean; error?: string; id?: string; notice?: string } | undefined;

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
  // Signed-in senders get a thread back (they can read quote_requests they own); anonymous senders can't read rows, so no select.
  if (user) {
    const { data, error } = await supabase.from("quote_requests").insert({ ...parsed.data, buyer_id: user.id }).select("id").single();
    if (error || !data) return { error: "Could not send your request. Please try again." };
    return { ok: true, id: data.id };
  }
  const { error } = await supabase.from("quote_requests").insert({ ...parsed.data, buyer_id: null });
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
  const next = form.get("next")?.toString() || "";
  const explicit = next.startsWith("/") && !next.startsWith("//") && next !== "/dashboard";
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("x-forwarded-host") ?? h.get("host")}`;
  const emailRedirectTo = `${origin}/auth/confirm?next=${encodeURIComponent(explicit ? next : "/")}`;
  if (mode === "signup") {
    const { data, error } = await supabase.auth.signUp({
      email: email.data,
      password: password.data,
      options: { emailRedirectTo, data: { full_name: form.get("full_name")?.toString() || undefined } },
    });
    if (error) return { error: error.message };
    // Email confirmation is on: there is no session until the link in the email is clicked.
    if (!data.session) return { ok: true, notice: `Almost there. We sent a confirmation link to ${email.data}. Open it to finish creating your account.` };
  } else {
    const { error } = await supabase.auth.signInWithPassword({ email: email.data, password: password.data });
    if (error?.code === "email_not_confirmed") {
      await supabase.auth.resend({ type: "signup", email: email.data, options: { emailRedirectTo } });
      return { error: `Your email isn't confirmed yet. We sent a new confirmation link to ${email.data}. Open it, then sign in.` };
    }
    if (error?.code === "invalid_credentials") return { error: "Wrong email or password. New here? Use Create account." };
    if (error) return { error: error.message };
  }
  if (explicit) redirect(next);
  // No destination asked for: firm owners land on their firm dashboard, everyone else on the buyer dashboard.
  const { data: auth } = await supabase.auth.getUser();
  const { data: firm } = auth.user ? await supabase.from("providers").select("id").eq("owner_id", auth.user.id).maybeSingle() : { data: null };
  redirect(firm ? "/dashboard" : "/dashboard/buyer");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
