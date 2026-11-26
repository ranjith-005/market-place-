import { deleteItem, saveMember } from "@/app/actions-dashboard";
import { PageHead } from "@/components/dash-charts";
import { requireFirm } from "@/lib/firm";

export const metadata = { title: "Team members" };

export default async function Team() {
  const { supabase, user, profile, firm } = await requireFirm("/dashboard/team");
  const { data: team } = await supabase.from("provider_team").select("*").eq("provider_id", firm.id).order("created_at");

  return (
    <div>
      <PageHead title="Team members" intro="The people who run this profile with you. Only you, the owner, can sign in to the dashboard for now; shared sign-in for team members is coming." />
      <ul className="divide-y divide-line rounded-xl border border-line bg-card">
        <li className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
          <span><span className="font-medium">{profile?.full_name ?? user.email}</span> <span className="text-muted">· {user.email}</span></span>
          <span className="chip text-brand">Owner</span>
        </li>
        {(team ?? []).map((m) => (
          <li key={m.id} className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
            <span><span className="font-medium">{m.name}</span> <span className="text-muted">{[m.title, m.email].filter(Boolean).join(" · ")}</span></span>
            <span className="flex items-center gap-3">
              <span className="chip">{m.role}</span>
              <form action={deleteItem}><input type="hidden" name="kind" value="member" /><input type="hidden" name="id" value={m.id} /><button className="text-muted hover:text-bad">Remove</button></form>
            </span>
          </li>
        ))}
      </ul>
      <form action={saveMember} className="card mt-6 grid gap-4 p-5 sm:grid-cols-5 sm:items-end">
        <div><label className="label" htmlFor="tm-n">Name</label><input id="tm-n" name="name" required minLength={2} className="input" /></div>
        <div><label className="label" htmlFor="tm-t">Job title</label><input id="tm-t" name="title" className="input" /></div>
        <div><label className="label" htmlFor="tm-e">Work email</label><input id="tm-e" name="email" type="email" className="input" /></div>
        <div>
          <label className="label" htmlFor="tm-r">Role</label>
          <select id="tm-r" name="role" className="input" defaultValue="viewer">
            <option value="admin">Admin</option><option value="editor">Editor</option><option value="viewer">Viewer</option>
          </select>
        </div>
        <button className="btn-primary">Add member</button>
      </form>
    </div>
  );
}
