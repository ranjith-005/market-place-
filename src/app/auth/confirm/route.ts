import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

// Landing point for the link in Supabase's confirmation email. Finishes sign-up, then sends the user on.
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;
  const nextParam = url.searchParams.get("next") ?? "/";
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/";

  const supabase = await createClient();
  const { error } = code
    ? await supabase.auth.exchangeCodeForSession(code)
    : tokenHash && type
      ? await supabase.auth.verifyOtp({ token_hash: tokenHash, type })
      : { error: new Error("missing code") };

  if (error) return NextResponse.redirect(new URL("/login?confirm=failed", url.origin));
  if (next !== "/") return NextResponse.redirect(new URL(next, url.origin));
  const { data: auth } = await supabase.auth.getUser();
  const { data: firm } = auth.user ? await supabase.from("providers").select("id").eq("owner_id", auth.user.id).maybeSingle() : { data: null };
  return NextResponse.redirect(new URL(firm ? "/dashboard" : "/dashboard/buyer", url.origin));
}
