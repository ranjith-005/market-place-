import Link from "next/link";
import { PageHead } from "@/components/dash-charts";
import { requireFirm } from "@/lib/firm";

export const metadata = { title: "Leads" };

export default async function Leads() {
  const { supabase, firm } = await requireFirm("/dashboard/leads");
  const { data: quotes } = await supabase.from("quote_requests").select("*").eq("provider_id", firm.id).order("created_at", { ascending: false });

  return (
    <div>
      <PageHead title="Leads" intro="Every quote request from your profile. Requests also go to your sales email.">
        <a href="/dashboard/leads/export" className="btn-ghost" download>Download CSV</a>
      </PageHead>
      <div className="overflow-x-auto rounded-xl border border-line">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="bg-card text-muted">
            <tr>{["Date", "Name", "Company", "Budget", "Start", "Brief", ""].map((h) => <th key={h} className="p-3 font-medium">{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-line">
            {(quotes ?? []).map((q) => (
              <tr key={q.id} className="align-top">
                <td className="whitespace-nowrap p-3 tabular-nums">{new Date(q.created_at).toLocaleDateString("en-GB")}</td>
                <td className="p-3"><p>{q.name}</p><a href={`mailto:${q.email}`} className="text-brand">{q.email}</a></td>
                <td className="p-3">{q.company ?? "–"}</td>
                <td className="whitespace-nowrap p-3">{q.budget ?? "–"}</td>
                <td className="whitespace-nowrap p-3">{q.timeline ?? "–"}</td>
                <td className="max-w-xs p-3"><p className="line-clamp-3">{q.message}</p></td>
                <td className="whitespace-nowrap p-3">{q.buyer_id ? <Link href={`/quotes/${q.id}`} className="text-brand underline">Reply</Link> : <a href={`mailto:${q.email}`} className="text-brand underline">Email</a>}</td>
              </tr>
            ))}
            {!quotes?.length && <tr><td colSpan={7} className="p-4 text-muted">No leads yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
