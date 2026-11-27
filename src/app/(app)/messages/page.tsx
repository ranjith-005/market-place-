import Link from "next/link";
import { redirect } from "next/navigation";
import { messageFirmFromProject } from "@/app/actions-parity";
import { InboxTabs } from "@/components/inbox-tabs";
import { getUser } from "@/lib/supabase/server";

export const metadata = { title: "Inbox" };

type Msg = { body: string; sender_id: string; created_at: string };
type Thread = { id: string; with: string; sub: string; preview: string; at: string; yourTurn: boolean; side: "buyer" | "firm" };

function EmptyBubble() {
  return (
    <svg viewBox="0 0 120 120" className="h-32 w-32 text-muted" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M22 18h12M50 18h20M86 18h12a8 8 0 0 1 8 8v10M106 56v14a8 8 0 0 1-8 8H86M70 78H52M22 18a8 8 0 0 0-8 8v12M14 56v20M14 76v24l18-18" strokeDasharray="0" />
    </svg>
  );
}

type Resp = { id: string; project_id: string; provider_id: string; message: string; created_at: string; providers: { name: string; slug: string } | null; projects: { title: string } | null };

export default async function Messages({ searchParams }: PageProps<"/messages">) {
  const { tab } = await searchParams;
  const { supabase, user } = await getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(tab === "responses" ? "/messages?tab=responses" : "/messages")}`);

  const { data: firm } = await supabase.from("providers").select("id, name").eq("owner_id", user.id).maybeSingle();
  const { data: myProjects } = await supabase.from("projects").select("id").eq("buyer_id", user.id);
  const projectIds = (myProjects ?? []).map((p) => p.id);
  const { data: respRows } = projectIds.length
    ? await supabase.from("project_responses").select("id, project_id, provider_id, message, created_at, providers(name, slug), projects(title)").in("project_id", projectIds).order("created_at", { ascending: false })
    : { data: [] };
  const responses = (respRows ?? []) as unknown as Resp[];
  const { count: invites } = firm
    ? await supabase.from("project_matches").select("project_id", { count: "exact", head: true }).eq("provider_id", firm.id).eq("invited", true).is("archived_at", null)
    : { count: 0 };

  if (tab === "responses") {
    return (
      <div className="max-w-4xl space-y-6">
        <InboxTabs active="responses" isFirm={Boolean(firm)} counts={{ responses: responses.length, invitations: invites ?? 0 }} />
        {responses.length === 0 ? (
          <div className="py-6">
            <p className="text-lg text-muted">When firms you invite to a project reply, their answers show up here. Reply to start a conversation.</p>
            <Link href="/get-a-quote" className="btn-primary mt-6">Post a project</Link>
          </div>
        ) : (
          <ul className="space-y-3">
            {responses.map((r) => (
              <li key={r.id} className="card p-5 text-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium">{r.providers?.name} <span className="font-normal text-muted">replied to</span> <Link href={`/projects/${r.project_id}`} className="text-brand underline">{r.projects?.title}</Link></p>
                    <p className="text-xs text-muted">{new Date(r.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</p>
                  </div>
                  <form action={messageFirmFromProject}>
                    <input type="hidden" name="project_id" value={r.project_id} />
                    <input type="hidden" name="provider_id" value={r.provider_id} />
                    <button className="btn-primary min-h-9 px-4 text-sm">Reply</button>
                  </form>
                </div>
                <p className="mt-2 whitespace-pre-line">{r.message}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }
  const [{ data: sent }, { data: received }] = await Promise.all([
    supabase.from("quote_requests").select("id, message, created_at, providers(name), quote_messages(body, sender_id, created_at)").eq("buyer_id", user.id),
    firm
      ? supabase.from("quote_requests").select("id, name, company, message, created_at, quote_messages(body, sender_id, created_at)").eq("provider_id", firm.id).not("buyer_id", "is", null)
      : Promise.resolve({ data: [] as never[] }),
  ]);

  const last = (m: Msg[] | null) => [...(m ?? [])].sort((a, b) => a.created_at.localeCompare(b.created_at)).at(-1);
  const threads: Thread[] = [
    ...(sent ?? []).map((q) => {
      const l = last(q.quote_messages as Msg[]);
      return { id: q.id, with: (q.providers as unknown as { name: string } | null)?.name ?? "Firm", sub: "Your quote request", preview: l?.body ?? q.message, at: l?.created_at ?? q.created_at, yourTurn: Boolean(l && l.sender_id !== user.id), side: "buyer" as const };
    }),
    ...((received ?? []) as { id: string; name: string; company: string | null; message: string; created_at: string; quote_messages: Msg[] }[]).map((q) => {
      const l = last(q.quote_messages);
      return { id: q.id, with: q.name, sub: q.company ? `${q.company} · lead for ${firm!.name}` : `Lead for ${firm!.name}`, preview: l?.body ?? q.message, at: l?.created_at ?? q.created_at, yourTurn: !l || l.sender_id !== user.id, side: "firm" as const };
    }),
  ].sort((a, b) => b.at.localeCompare(a.at));

  const tabs = <InboxTabs active="conversations" isFirm={Boolean(firm)} counts={{ conversations: threads.filter((t) => t.yourTurn).length, responses: responses.length, invitations: invites ?? 0 }} />;

  if (!threads.length) {
    return (
      <div className="max-w-4xl space-y-6">
      {tabs}
      <div className="max-w-3xl py-4">
        <EmptyBubble />
        <h2 className="mt-6 font-display text-3xl">No conversations yet</h2>
        <p className="mt-3 text-lg text-muted">When you request a quote from a firm, or a buyer contacts your firm, the conversation shows up here.</p>
        <Link href="/directory" className="btn-primary mt-8 min-h-14 px-8 text-lg">Find a service provider <span aria-hidden>›</span></Link>
        <p className="mt-8 text-lg">
          <span className="text-muted">Not sure where to start? </span>
          <Link href="/get-a-quote" className="font-semibold text-brand hover:underline">Post a project and get matched <span aria-hidden>›</span></Link>
        </p>
      </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl">
      {tabs}
      <div className="mt-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-muted">{threads.length} {threads.length === 1 ? "conversation" : "conversations"}{threads.some((t) => t.yourTurn) ? ` · ${threads.filter((t) => t.yourTurn).length} waiting for you` : ""}</p>
        </div>
        <Link href="/get-a-quote" className="btn-ghost">Post a project</Link>
      </div>
      <ul className="mt-6 divide-y divide-line overflow-hidden rounded-xl border border-line bg-card">
        {threads.map((t) => (
          <li key={t.id}>
            <Link href={`/quotes/${t.id}`} className="flex items-center gap-4 p-4 transition-colors hover:bg-surface">
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-surface font-semibold text-brand" aria-hidden>{t.with.slice(0, 1)}</span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <span className={`truncate ${t.yourTurn ? "font-semibold" : "font-medium"}`}>{t.with}</span>
                  <span className="chip shrink-0">{t.side === "buyer" ? "You asked" : "Lead"}</span>
                </span>
                <span className="block truncate text-sm text-muted">{t.sub}: {t.preview}</span>
              </span>
              <span className="shrink-0 text-right text-xs text-muted">
                <span className="block">{new Date(t.at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</span>
                {t.yourTurn && <span className="mt-1 inline-block rounded-full bg-brand px-2 font-medium text-brand-ink">Your turn</span>}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
