import Link from "next/link";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";

export const metadata = { title: "Messages" };

type Msg = { body: string; sender_id: string; created_at: string };
type Thread = { id: string; with: string; sub: string; preview: string; at: string; yourTurn: boolean; side: "buyer" | "firm" };

function EmptyBubble() {
  return (
    <svg viewBox="0 0 120 120" className="h-32 w-32 text-muted" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M22 18h12M50 18h20M86 18h12a8 8 0 0 1 8 8v10M106 56v14a8 8 0 0 1-8 8H86M70 78H52M22 18a8 8 0 0 0-8 8v12M14 56v20M14 76v24l18-18" strokeDasharray="0" />
    </svg>
  );
}

export default async function Messages() {
  const { supabase, user } = await getUser();
  if (!user) redirect("/login?next=/messages");

  const { data: firm } = await supabase.from("providers").select("id, name").eq("owner_id", user.id).maybeSingle();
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

  if (!threads.length) {
    return (
      <div className="max-w-3xl py-10">
        <EmptyBubble />
        <h1 className="mt-6 font-display text-4xl">No messages yet</h1>
        <p className="mt-3 text-lg text-muted">When you contact a firm or ask for a quote, their replies show up here.</p>
        <Link href="/directory" className="btn-primary mt-8 min-h-14 px-8 text-lg">Find a service provider <span aria-hidden>›</span></Link>
        <p className="mt-8 text-lg">
          <span className="text-muted">Not sure where to start? </span>
          <Link href="/get-a-quote" className="font-semibold text-brand hover:underline">Get matched with a firm <span aria-hidden>›</span></Link>
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-4xl">Messages</h1>
          <p className="mt-1 text-muted">{threads.length} {threads.length === 1 ? "conversation" : "conversations"}{threads.some((t) => t.yourTurn) ? ` · ${threads.filter((t) => t.yourTurn).length} waiting for you` : ""}</p>
        </div>
        <Link href="/get-a-quote" className="btn-ghost">Get a quote</Link>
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
