import { NextResponse } from "next/server";
import { z } from "zod";
import { aiEnabled, interviewStep } from "@/lib/ai";
import { getUser } from "@/lib/supabase/server";

const Body = z.object({
  firm: z.string().min(1).max(120),
  transcript: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(3000) })).max(30),
});

export async function POST(req: Request) {
  const { user } = await getUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  if (!aiEnabled()) return NextResponse.json({ error: "The guided review needs ANTHROPIC_API_KEY. Use the form instead." }, { status: 503 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Bad request" }, { status: 400 });
  try {
    const turn = await interviewStep(parsed.data.firm, parsed.data.transcript);
    if (!turn) return NextResponse.json({ error: "No answer. Try again." }, { status: 502 });
    return NextResponse.json(turn);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "AI error" }, { status: 502 });
  }
}
