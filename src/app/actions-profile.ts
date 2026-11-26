"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getUser } from "@/lib/supabase/server";

const opt = (max: number) => z.string().trim().max(max).optional().nullable().transform((v) => v || null);
const url = z.string().trim().max(300).optional().nullable().transform((v) => v || null)
  .refine((v) => !v || /^https?:\/\/\S+$/.test(v), "Links must start with http:// or https://");
const list = (max = 30) => z.array(z.string().trim().max(80)).max(max).default([]);
const split = z.array(z.object({ name: z.string().trim().max(80), pct: z.number().int().min(0).max(100) })).max(40);
const total = (s: { pct: number }[]) => s.reduce((a, x) => a + x.pct, 0);

const SECTIONS = {
  company: z.object({
    name: z.string().trim().min(2, "Add your company name.").max(120),
    website: url, sales_email: z.email("Check the sales email.").max(200).or(z.literal("")).transform((v) => v || null),
    scheduling_link: url, phone: opt(40), founded: z.coerce.number().int().min(1800).max(2100).nullable().optional(),
    team_size: opt(20), tagline: opt(50), video_url: url, languages: list(20),
    description: opt(2000),
  }),
  team: z.object({ story: opt(500) }),
  clients_ideal: z.object({
    min_project: z.coerce.number().int().min(0).nullable().optional(), hourly_rate: opt(20),
    ideal_budgets: list(), ideal_sizes: list(), ideal_employees: list(),
    ideal_locations: opt(300), ideal_industries: opt(300), ideal_notes: opt(1000),
  }),
  locations: z.object({
    timezone: opt(60),
    locations: z.array(z.object({ country: z.string().trim().min(1).max(80), city: z.string().trim().min(1).max(80), street: opt(160), phone: opt(40), employees: opt(20) })).min(1, "Add your headquarters.").max(10),
  }),
  social: z.object({ linkedin_url: url, facebook_url: url, x_url: url }),
  tracking: z.object({
    ga_id: z.string().trim().max(30).optional().nullable().transform((v) => v || null).refine((v) => !v || /^G-[A-Z0-9]{4,}$/i.test(v), "A GA4 ID looks like G-XXXXXXXXXX."),
    custom_urls: z.array(z.object({ label: z.string().trim().min(1).max(60), url: z.string().trim().regex(/^https?:\/\/\S+$/, "Links must start with http:// or https://").max(300) })).max(10),
  }),
  services: z.object({ services: z.array(z.object({ category_id: z.number().int(), pct: z.number().int().min(0).max(100) })).min(1).max(30) }),
  industries: z.object({ industries: split }),
  clients: z.object({ client_split: split }),
  diversity: z.object({ diversity: list(5), diversity_na: z.boolean() }),
} as const;

export type Section = keyof typeof SECTIONS;

export async function saveProfileSection(section: Section, input: unknown): Promise<{ ok?: boolean; error?: string }> {
  const { supabase, user } = await getUser();
  if (!user) return { error: "Your session ended. Sign in again." };
  const { data: firm } = await supabase.from("providers").select("id, slug").eq("owner_id", user.id).maybeSingle();
  if (!firm) return { error: "List your firm first." };
  const schema = SECTIONS[section];
  if (!schema) return { error: "Unknown section." };
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the form." };
  const d = parsed.data as Record<string, unknown>;

  let error: string | undefined;
  if (section === "locations") {
    const locs = d.locations as { country: string; city: string }[];
    await supabase.from("provider_locations").delete().eq("provider_id", firm.id);
    await supabase.from("provider_locations").insert(locs.map((l, i) => ({ ...l, provider_id: firm.id, is_hq: i === 0, position: i })));
    const r = await supabase.from("providers").update({ timezone: d.timezone, hq_city: locs[0].city, hq_country: locs[0].country }).eq("id", firm.id);
    error = r.error?.message;
  } else if (section === "services") {
    const svc = d.services as { category_id: number; pct: number }[];
    if (total(svc) !== 100) return { error: `Service lines add up to ${total(svc)}%. They need to total 100%.` };
    await supabase.from("provider_services").delete().eq("provider_id", firm.id);
    await supabase.from("provider_services").insert(svc.filter((s) => s.pct > 0).map((s) => ({ provider_id: firm.id, category_id: s.category_id, focus_pct: s.pct })));
  } else if (section === "industries" || section === "clients") {
    const key = section === "industries" ? "industries" : "client_split";
    const s = (d[key] as { name: string; pct: number }[]).filter((x) => x.pct > 0);
    if (s.length && total(s) !== 100) return { error: `These add up to ${total(s)}%. They need to total 100%.` };
    const r = await supabase.from("providers").update({ [key]: s }).eq("id", firm.id);
    error = r.error?.message;
  } else {
    const r = await supabase.from("providers").update(d).eq("id", firm.id);
    error = r.error?.message;
  }
  if (error) return { error };
  revalidatePath("/dashboard/profile");
  revalidatePath(`/provider/${firm.slug}`);
  return { ok: true };
}
