import Link from "next/link";
import { PageHead } from "@/components/dash-charts";
import { requireFirm } from "@/lib/firm";

export const metadata = { title: "Messages" };

export default async function Messages() {
  const { supabase, user, firm } = await requireFirm("/dashboard/messages");
  const { data: quotes } = await supabase.from("quote_requests")
    .select("id, name, company, message, created_at, buyer_id, quote_messages(body, sender_id, created_at)")
    .eq("provider_id", firm.id).not("buyer_id", "is", null);

  const threads = (quotes ?? []).map((q) => {
    const msgs = [...(q.quote_messages ?? [])].sort((a, b) => a.created_at.localeCompare(b.created_at));
    const last = msgs.at(-1);
    return { ...q, last, lastAt: last?.created_at ?? q.created_at, waiting: !last || last.sender_id !== user.id, count: msgs.length };
  }).sort((a, b) => b.lastAt.localeCompare(a.lastAt));

  return (
    <div>
      <PageHead title="Messages" intro="Conversations with buyers who sent you a quote request while signed in. Requests sent without an account arrive by email; see Leads." />
      <ul className="divide-y divide-line rounded-xl border border-line bg-card">
        {threads.map((t) => (
          <li key={t.id}>
            <Link href={`/quotes/${t.id}`} className="flex items-center gap-4 p-4 transition-colors hover:bg-surface">
              <div className="grid size-10 shrink-0 place-items-center rounded-full bg-surface font-medium text-brand" aria-hidden>{t.name.slice(0, 1)}</div>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 font-medium">{t.name}{t.company && <span className="text-sm font-normal text-muted">· {t.company}</span>}</p>
                <p className="truncate text-sm text-muted">{t.last?.body ?? t.message}</p>
              </div>
              <div className="shrink-0 text-right text-xs text-muted">
                <p>{new Date(t.lastAt).toLocaleDateString("en-GB")}</p>
                {t.waiting && <p className="mt-1 rounded-full bg-brand px-2 font-medium text-brand-ink">Your turn</p>}
              </div>
            </Link>
          </li>
        ))}
        {!threads.length && <li className="p-6 text-muted">No conversations yet.</li>}
      </ul>
    </div>
  );
}
