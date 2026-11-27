import { redirect } from "next/navigation";
import { cache } from "react";
import { getUser } from "@/lib/supabase/server";

// The signed-in user's firm, for dashboard pages. Sends visitors to sign in, and users without a firm to the wizard.
export const getMyFirm = cache(async (path = "/dashboard") => {
  const { supabase, user, profile } = await getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(path)}`);
  const { data: firm } = await supabase.from("providers").select("*").eq("owner_id", user.id).maybeSingle();
  return { supabase, user, profile, firm };
});

export async function requireFirm(path: string) {
  const ctx = await getMyFirm(path);
  if (!ctx.firm) redirect("/list-your-firm");
  return { ...ctx, firm: ctx.firm! };
}

// Same lookup without redirects, for layouts (which don't know the current path); pages do their own sign-in check.
export const peekMyFirm = cache(async () => {
  const { supabase, user } = await getUser();
  if (!user) return { supabase, firm: null };
  const { data: firm } = await supabase.from("providers").select("*").eq("owner_id", user.id).maybeSingle();
  return { supabase, firm };
});
