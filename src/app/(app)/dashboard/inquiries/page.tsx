import Link from "next/link";
import { archiveInquiry } from "@/app/actions-dashboard";
import { respondToProject } from "@/app/actions-parity";
import { InboxTabs } from "@/components/inbox-tabs";
import { requireFirm } from "@/lib/firm";

export const metadata = { title: "Project invitations" };

type Project = { id: string; title: string; description: string; budget: string; timeline: string; status: string; created_at: string };
type Row = { project_id: string; score: number; reason: string | null; archived_at: string | null; projects: Project | null };
const DAY = 864e5;

function Section({ title, intro, children, empty }: { title: string; intro: string; children: React.ReactNode[]; empty: string }) {
  return (
    <section className="card p-6 sm:p-8">
      <h2 className="font-display text-2xl">{title} {children.length > 0 && <span className="ml-1 align-middle text-base font-normal text-muted tabular-nums">({children.length})</span>}</h2>
      <p className="mt-1 text-sm text-muted">{intro}</p>
      {children.length ? <div className="mt-5 space-y-3">{children}</div> : <p className="mt-5 rounded-lg bg-paper p-4 text-sm text-muted">{empty}</p>}
    </section>
  );
}

export default async function Inquiries() {
  const { supabase, firm } = await requireFirm("/dashboard/inquiries");
  const [{ data: invites }, { data: responded }] = await Promise.all([
    supabase.from("project_matches").select("project_id, score, reason, archived_at, projects(id, title, description, budget, timeline, status, created_at)").eq("provider_id", firm.id).eq("invited", true),
    supabase.from("project_responses").select("project_id, message, created_at").eq("provider_id", firm.id),
  ]);
  const replies = new Map((responded ?? []).map((r) => [r.project_id, r]));
  const now = new Date().getTime();
  const rows = ((invites ?? []) as unknown as Row[]).filter((r) => r.projects).sort((a, b) => b.projects!.created_at.localeCompare(a.projects!.created_at));
  const archived = rows.filter((r) => r.archived_at && now - new Date(r.archived_at).getTime() < 30 * DAY);
  const live = rows.filter((r) => !r.archived_at);
  const incoming = live.filter((r) => !replies.has(r.project_id));
  const talking = live.filter((r) => replies.has(r.project_id));

  const Card = ({ r, mode }: { r: Row; mode: "incoming" | "talking" | "archived" }) => {
    const p = r.projects!;
    const reply = replies.get(r.project_id);
    const age = Math.floor((now - new Date(p.created_at).getTime()) / 36e5);
    const left = r.archived_at ? 30 - Math.floor((now - new Date(r.archived_at).getTime()) / DAY) : 0;
    return (
      <article className="rounded-xl border border-line p-5 text-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-display text-xl">{p.title}</h3>
            <p className="text-muted">{p.budget} · {p.timeline} · {age < 24 ? `${age}h ago` : `${Math.floor(age / 24)}d ago`}{p.status === "closed" ? " · closed by buyer" : ""}</p>
          </div>
          <div className="flex items-center gap-2">
            {mode === "incoming" && age < 24 && <span className="chip text-cta">Reply within 24h</span>}
            <span className="chip">fit {r.score}/100</span>
          </div>
        </div>
        <p className="mt-3 whitespace-pre-line">{p.description}</p>
        {r.reason && <p className="mt-2 text-muted">Why you matched: {r.reason}</p>}

        {mode === "incoming" && p.status !== "closed" && (
          <div className="mt-4">
            <form id={`reply-${p.id}`} action={respondToProject} className="space-y-2">
              <input type="hidden" name="project_id" value={p.id} />
              <input type="hidden" name="provider_id" value={firm.id} />
              <label className="label" htmlFor={`resp-${p.id}`}>Your reply to the buyer</label>
              <textarea id={`resp-${p.id}`} name="message" rows={3} minLength={10} required className="input" placeholder="Relevant work, a rough approach and when you could start." />
            </form>
            <div className="mt-2 flex flex-wrap gap-2">
              <button form={`reply-${p.id}`} className="btn-primary">Send reply</button>
              <form action={archiveInquiry}>
                <input type="hidden" name="project_id" value={p.id} />
                <input type="hidden" name="archive" value="1" />
                <button className="btn-ghost">Pass</button>
              </form>
            </div>
          </div>
        )}
        {mode === "talking" && reply && (
          <div className="mt-4 rounded-lg bg-surface p-3">
            <p className="text-xs text-muted">Your reply · {new Date(reply.created_at).toLocaleDateString("en-GB")}</p>
            <p className="mt-1 whitespace-pre-line">{reply.message}</p>
          </div>
        )}
        {mode === "archived" && (
          <form action={archiveInquiry} className="mt-4 flex flex-wrap items-center gap-3">
            <input type="hidden" name="project_id" value={p.id} />
            <input type="hidden" name="archive" value="0" />
            <button className="btn-ghost">Move back to incoming</button>
            <span className="text-muted">{left} {left === 1 ? "day" : "days"} left to respond</span>
          </form>
        )}
      </article>
    );
  };

  return (
    <div className="space-y-6">
      <InboxTabs active="invitations" isFirm counts={{ invitations: incoming.length }} />

      <section className="relative overflow-hidden rounded-2xl bg-head p-8 text-head-ink sm:p-10">
        <svg className="pointer-events-none absolute -right-6 -top-6 h-56 w-72 text-progress/40" viewBox="0 0 200 160" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden>
          {[0, 1, 2].map((r) => [0, 1, 2].map((c) => {
            const x = 30 + c * 56 + (r % 2) * 28, y = 20 + r * 48;
            return <path key={`${r}${c}`} d={`M${x} ${y - 28}l24 14v28l-24 14-24-14v-28z`} />;
          }))}
        </svg>
        <h2 className="relative max-w-3xl font-display text-3xl">Update what you&apos;re looking for in your <span className="text-progress">ideal client</span> so we can match you with the right buyers.</h2>
        <Link href="/dashboard/profile?section=clients_ideal" className="relative mt-6 inline-flex min-h-12 items-center rounded-md bg-card px-6 font-medium text-ink hover:bg-surface">Update ideal client profile</Link>
      </section>

      <Section title="Incoming projects" intro="Buyers are waiting to hear from you on these. Reply within the first 24 hours if you can."
        empty="No new projects right now. Buyers invite firms whose profile fits their brief, so keep your service lines and ideal client up to date.">
        {incoming.map((r) => <Card key={r.project_id} r={r} mode="incoming" />)}
      </Section>
      <Section title="Conversations in progress" intro="Projects you replied to. Check back for the buyer's answer."
        empty="Once you reply to a project, it moves here.">
        {talking.map((r) => <Card key={r.project_id} r={r} mode="talking" />)}
      </Section>
      <Section title="Archived" intro="Projects you passed on. You have 30 days from archiving to look again and reply."
        empty="Nothing archived.">
        {archived.map((r) => <Card key={r.project_id} r={r} mode="archived" />)}
      </Section>
    </div>
  );
}
