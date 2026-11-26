import { NextResponse } from "next/server";
import { getUser } from "@/lib/supabase/server";

const cell = (v: unknown) => {
  const s = String(v ?? "");
  // quote every cell, and defuse spreadsheet formulas
  return `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
};

export async function GET() {
  const { supabase, user } = await getUser();
  if (!user) return NextResponse.json({ error: "Sign in" }, { status: 401 });
  const { data: firm } = await supabase.from("providers").select("id, slug").eq("owner_id", user.id).maybeSingle();
  if (!firm) return NextResponse.json({ error: "No firm" }, { status: 404 });
  const { data: quotes } = await supabase.from("quote_requests").select("created_at, name, email, company, budget, timeline, message").eq("provider_id", firm.id).order("created_at", { ascending: false });
  const head = ["date", "name", "email", "company", "budget", "timeline", "message"];
  const csv = [head.join(","), ...(quotes ?? []).map((q) => [q.created_at.slice(0, 10), q.name, q.email, q.company, q.budget, q.timeline, q.message].map(cell).join(","))].join("\r\n");
  return new NextResponse(csv, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${firm.slug}-leads.csv"` },
  });
}
