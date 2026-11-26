"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getUser } from "@/lib/supabase/server";

const opt = (max: number) => z.string().trim().max(max).optional().transform((v) => v || null);

const Location = z.object({
  country: z.string().trim().max(80),
  city: z.string().trim().max(80),
  street: opt(160),
  phone: opt(40),
  employees: opt(20),
});

const Draft = z.object({
  full_name: opt(120),
  job_title: opt(120),
  name: z.string().trim().min(2, "Add your company name.").max(120),
  website: opt(200),
  sales_email: opt(200),
  scheduling_link: opt(200),
  phone: opt(40),
  founded: z.coerce.number().int().min(1800).max(2100).optional().nullable(),
  team_size: opt(20),
  tagline: opt(50),
  description: opt(2000),
  min_project: z.coerce.number().int().min(0).optional().nullable(),
  hourly_rate: opt(20),
  locations: z.array(Location).max(10).default([]),
  services: z.array(z.object({ category_id: z.number().int(), focus_pct: z.number().int().min(0).max(100) })).max(30).default([]),
});

export type OnboardingData = z.input<typeof Draft>;

// What a listing needs before it can go to review. Each message names the step to fix.
function missing(d: z.output<typeof Draft>) {
  const out: string[] = [];
  if (!d.website || !d.sales_email || !d.founded || !d.team_size || !d.tagline || (d.description?.length ?? 0) < 50)
    out.push("Step 2: fill in every company field, with a description of at least 50 characters.");
  if (d.sales_email && !z.email().safeParse(d.sales_email).success) out.push("Step 2: the sales email doesn't look right.");
  if (d.min_project == null || !d.hourly_rate) out.push("Step 3: choose a minimum project size and an hourly rate.");
  if (!d.locations[0]?.country || !d.locations[0]?.city) out.push("Step 4: add your headquarters country and city.");
  const total = d.services.reduce((a, s) => a + s.focus_pct, 0);
  if (!d.services.length || total !== 100) out.push(`Step 5: your service lines add up to ${total}%. They need to total 100%.`);
  return out;
}

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 50);

export async function saveOnboarding(input: OnboardingData, step: number, submit: boolean): Promise<{ ok?: boolean; error?: string; slug?: string }> {
  const { supabase, user } = await getUser();
  if (!user) return { error: "Your session ended. Sign in again; your answers are still on this page." };
  const parsed = Draft.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the form." };
  const d = parsed.data;
  if (submit) {
    const m = missing(d);
    if (m.length) return { error: m.join(" ") };
  }

  if (d.full_name || d.job_title) {
    await supabase.from("profiles").update({ full_name: d.full_name ?? undefined, job_title: d.job_title ?? undefined }).eq("id", user.id);
  }

  const hq = d.locations[0];
  const fields = {
    name: d.name, website: d.website, sales_email: d.sales_email, scheduling_link: d.scheduling_link, phone: d.phone,
    founded: d.founded ?? null, team_size: d.team_size, tagline: d.tagline, description: d.description,
    min_project: d.min_project ?? null, hourly_rate: d.hourly_rate,
    hq_city: hq?.city || null, hq_country: hq?.country || null,
    onboarding_step: submit ? 6 : step,
    ...(submit ? { submitted_at: new Date().toISOString() } : {}),
  };

  const { data: existing } = await supabase.from("providers").select("id, slug").eq("owner_id", user.id).maybeSingle();
  let id = existing?.id;
  let slug = existing?.slug;
  if (id) {
    const { error } = await supabase.from("providers").update(fields).eq("id", id);
    if (error) return { error: error.message };
  } else {
    slug = `${slugify(d.name) || "firm"}-${Math.random().toString(36).slice(2, 6)}`;
    const { data, error } = await supabase.from("providers").insert({ ...fields, slug, owner_id: user.id, published: false }).select("id").single();
    if (error) return { error: error.message };
    id = data.id;
  }

  await supabase.from("provider_locations").delete().eq("provider_id", id);
  const locs = d.locations.filter((l) => l.country && l.city).map((l, i) => ({ ...l, provider_id: id, is_hq: i === 0, position: i }));
  if (locs.length) await supabase.from("provider_locations").insert(locs);

  await supabase.from("provider_services").delete().eq("provider_id", id);
  const svc = d.services.filter((s) => s.focus_pct > 0).map((s) => ({ ...s, provider_id: id }));
  if (svc.length) await supabase.from("provider_services").insert(svc);

  revalidatePath("/dashboard");
  revalidatePath("/", "layout");
  return { ok: true, slug };
}

export async function publishFirm(form: FormData) {
  const { supabase, profile } = await getUser();
  if (profile?.role !== "admin") return;
  const id = z.guid().parse(form.get("id"));
  await supabase.from("providers").update({ published: form.get("publish") === "1" }).eq("id", id);
  revalidatePath("/", "layout");
}
