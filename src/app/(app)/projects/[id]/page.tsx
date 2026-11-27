import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { closeProject, inviteFirms, messageFirmFromProject, rematchProject } from "@/app/actions-parity";
import { Stars, money } from "@/components/ui";
import { getUser } from "@/lib/supabase/server";

export const metadata = { title: "Project" };

type Match = {
  provider_id: string; score: number; reason: string; source: string; invited: boolean;
  providers: { name: string; slug: string; hourly_rate: string; min_project: number; hq_city: string } | null;
};

export default async function ProjectPage({ params }: PageProps<"/projects/[id]">) {
  const { id } = await params;
  const { supabase, user } = await getUser();
  if (!user) redirect(`/login?next=/projects/${id}`);
  const { data: project } = await supabase.from("projects").select("*, categories(name)").eq("id", id).maybeSingle();
  if (!project) notFound();
  if (project.buyer_id !== user.id) redirect("/dashboard/buyer");
  const [{ data: matches }, { data: responses }] = await Promise.all([
    supabase.from("project_matches").select("*, providers(name, slug, hourly_rate, min_project, hq_city)").eq("project_id", id).order("score", { ascending: false }),
    supabase.from("project_responses").select("*, providers(name, slug)").eq("project_id", id).order("created_at"),
  ]);
  const ids = (matches ?? []).map((m) => m.provider_id);
  const { data: stats } = ids.length ? await supabase.from("provider_stats").select("*").in("provider_id", ids) : { data: [] };
  const st = (pid: string) => (stats ?? []).find((s: { provider_id: string }) => s.provider_id === pid);
  const list = (matches ?? []) as Match[];
  const invitedCount = list.filter((m) => m.invited).length;

  return (
    <div className="space-y-8">
      <div>
        <Link href="/dashboard/buyer" className="text-sm text-muted">← Buyer dashboard</Link>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="font-display text-3xl">{project.title}</h1>
          <span className="chip">{project.status}</span>
        </div>
        <p className="mt-1 text-sm text-muted">
          {(project.categories as { name: string } | null)?.name} · {project.budget} · {project.timeline}
        </p>
        <p className="mt-3 max-w-3xl whitespace-pre-line">{project.description}</p>
      </div>

      <section>
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-xl">Matched firms</h2>
            <p className="text-sm text-muted">
              {list[0]?.source === "ai" ? "Picked by SmartMatch from your brief." : "Matched on service, budget and Vettd score."} Invite up to three; only invited firms see the project.
            </p>
          </div>
          <form action={rematchProject}><input type="hidden" name="project_id" value={id} /><button className="btn-ghost">Match again</button></form>
        </div>
        <form action={inviteFirms} className="mt-4 space-y-3">
          <input type="hidden" name="project_id" value={id} />
          {list.length === 0 && <p className="card p-6 text-muted">No firms matched. Try a wider budget or another service.</p>}
          {list.map((m) => (
            <label key={m.provider_id} className="card flex cursor-pointer gap-4 p-4">
              <input type="checkbox" name="provider_id" value={m.provider_id} defaultChecked={m.invited} disabled={m.invited} className="mt-1 size-5 accent-[var(--brand)]" />
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-2">
                  <Link href={`/provider/${m.providers?.slug}`} className="font-medium hover:text-brand">{m.providers?.name}</Link>
                  <span className="text-sm text-muted">fit {m.score}/100</span>
                  {m.invited && <span className="chip">Invited</span>}
                </span>
                <span className="mt-1 block text-sm">{m.reason}</span>
                <span className="mt-1 flex items-center gap-2 text-xs text-muted">
                  <Stars value={Number(st(m.provider_id)?.avg_rating ?? 0)} /> {Number(st(m.provider_id)?.avg_rating ?? 0).toFixed(1)} ·
                  ${m.providers?.hourly_rate}/hr · min {money(m.providers?.min_project ?? null)} · {m.providers?.hq_city}
                </span>
              </span>
            </label>
          ))}
          {list.length > 0 && invitedCount < 3 && project.status === "open" && (
            <button className="btn-primary">Invite selected firms</button>
          )}
        </form>
      </section>

      <section>
        <h2 className="font-display text-xl">Responses ({responses?.length ?? 0})</h2>
        <div className="mt-3 space-y-3">
          {(responses ?? []).map((r) => (
            <div key={r.id} className="card p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <Link href={`/provider/${r.providers?.slug}`} className="font-medium">{r.providers?.name}</Link>
                <form action={messageFirmFromProject}>
                  <input type="hidden" name="project_id" value={id} />
                  <input type="hidden" name="provider_id" value={r.provider_id} />
                  <button className="btn-primary min-h-9 px-4 text-sm">Reply</button>
                </form>
              </div>
              <p className="mt-1 whitespace-pre-line text-sm">{r.message}</p>
            </div>
          ))}
          {!responses?.length && <p className="text-sm text-muted">Invited firms reply here.</p>}
        </div>
      </section>

      {project.status === "open" && (
        <form action={closeProject}><input type="hidden" name="project_id" value={id} /><button className="btn-ghost">Close project</button></form>
      )}
    </div>
  );
}
