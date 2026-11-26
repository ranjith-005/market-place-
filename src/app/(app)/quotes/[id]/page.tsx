import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { sendQuoteMessage } from "@/app/actions-parity";
import { getUser } from "@/lib/supabase/server";

export const metadata = { title: "Quote request" };

export default async function QuoteThread({ params }: PageProps<"/quotes/[id]">) {
  const { id } = await params;
  const { supabase, user } = await getUser();
  if (!user) redirect(`/login?next=/quotes/${id}`);
  const { data: q } = await supabase.from("quote_requests").select("*, providers(name, slug, owner_id)").eq("id", id).maybeSingle();
  if (!q) notFound();
  const { data: msgs } = await supabase.from("quote_messages").select("*").eq("quote_id", id).order("created_at");
  const firm = q.providers as { name: string; slug: string; owner_id: string } | null;
  const isFirm = firm?.owner_id === user.id;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link href="/dashboard" className="text-sm text-muted">← Dashboard</Link>
      <div>
        <h1 className="font-display text-3xl">Quote: {firm?.name}</h1>
        <p className="text-sm text-muted">{q.name}{q.company ? `, ${q.company}` : ""} · {q.budget} · {q.timeline}</p>
      </div>
      <div className="card p-4">
        <p className="text-xs text-muted">Original brief</p>
        <p className="mt-1 whitespace-pre-line">{q.message}</p>
      </div>
      <ol className="space-y-3">
        {(msgs ?? []).map((m) => {
          const mine = m.sender_id === user.id;
          return (
            <li key={m.id} className={`max-w-[85%] rounded-xl p-3 ${mine ? "ml-auto bg-brand text-brand-ink" : "bg-surface"}`}>
              <p className="whitespace-pre-line text-sm">{m.body}</p>
              <p className={`mt-1 text-xs ${mine ? "opacity-70" : "text-muted"}`}>
                {mine ? "You" : isFirm ? q.name : firm?.name} · {new Date(m.created_at).toLocaleString()}
              </p>
            </li>
          );
        })}
      </ol>
      <form action={sendQuoteMessage} className="space-y-2">
        <input type="hidden" name="quote_id" value={id} />
        <label className="label" htmlFor="q-body">Reply</label>
        <textarea id="q-body" name="body" rows={3} required className="input" />
        <button className="btn-primary">Send reply</button>
      </form>
    </div>
  );
}
