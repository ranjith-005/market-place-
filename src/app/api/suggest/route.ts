import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q")?.trim().slice(0, 60) ?? "";
  if (q.length < 2) return NextResponse.json([]);
  const pattern = `%${q.replace(/[%_]/g, "")}%`;
  const supabase = await createClient();
  const [cats, firms] = await Promise.all([
    supabase.from("categories").select("slug, name").ilike("name", pattern).limit(4),
    supabase.from("providers").select("slug, name").eq("published", true).ilike("name", pattern).limit(5),
  ]);
  return NextResponse.json([
    ...(cats.data ?? []).map((c) => ({ kind: "category", label: c.name, href: `/directory/${c.slug}` })),
    ...(firms.data ?? []).map((p) => ({ kind: "provider", label: p.name, href: `/provider/${p.slug}` })),
  ]);
}
