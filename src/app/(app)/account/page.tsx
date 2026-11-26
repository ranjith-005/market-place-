import { redirect } from "next/navigation";
import { updateMyProfile } from "@/app/actions-dashboard";
import { getUser } from "@/lib/supabase/server";

export const metadata = { title: "Your profile" };

export default async function Account({ searchParams }: PageProps<"/account">) {
  const { supabase, user, profile } = await getUser();
  if (!user) redirect("/login?next=/account");
  const { saved } = await searchParams;
  const { data: p } = await supabase.from("profiles").select("full_name, company, job_title").eq("id", user.id).maybeSingle();

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="font-display text-4xl">Your profile</h1>
      <p className="mt-2 text-muted">Shown with reviews you write and on quote requests you send.</p>
      {saved && <p role="status" className="mt-4 rounded-lg bg-good/10 p-3 text-sm text-good">✓ Saved.</p>}
      <form action={updateMyProfile} className="card mt-6 space-y-4 p-6">
        <div><label className="label" htmlFor="ac-n">Full name</label><input id="ac-n" name="full_name" required maxLength={120} defaultValue={p?.full_name ?? ""} className="input" autoComplete="name" /></div>
        <div><label className="label" htmlFor="ac-t">Job title</label><input id="ac-t" name="job_title" maxLength={120} defaultValue={p?.job_title ?? ""} className="input" autoComplete="organization-title" /></div>
        <div><label className="label" htmlFor="ac-c">Company</label><input id="ac-c" name="company" maxLength={120} defaultValue={p?.company ?? ""} className="input" autoComplete="organization" /></div>
        <div><p className="label">Email</p><p className="text-muted">{user.email}</p></div>
        <div><p className="label">Account type</p><p className="text-muted capitalize">{profile?.role}</p></div>
        <button className="btn-primary">Save changes</button>
      </form>
    </div>
  );
}
