import Link from "next/link";
import { PageHead, Stat } from "@/components/dash-charts";
import { NextSteps } from "@/components/next-steps";
import { getMyFirm } from "@/lib/firm";

export const metadata = { title: "Buyer dashboard" };

export default async function BuyerDashboard() {
  const { supabase, user, firm } = await getMyFirm("/dashboard/buyer");
  const [{ data: projects }, { data: quotes }, { data: reviews }, { count: saved }] = await Promise.all([
    supabase.from("projects").select("id, title, status, budget, created_at, project_responses(count)").eq("buyer_id", user.id).order("created_at", { ascending: false }),
    supabase.from("quote_requests").select("id, message, created_at, providers(name, slug), quote_messages(created_at, sender_id)").eq("buyer_id", user.id).order("created_at", { ascending: false }),
    supabase.from("reviews").select("id, project_title, status, created_at, providers(name, slug)").eq("reviewer_id", user.id).order("created_at", { ascending: false }),
    supabase.from("shortlists").select("provider_id", { count: "exact", head: true }).eq("user_id", user.id),
  ]);
  const replies = (projects ?? []).reduce((a, p) => a + ((p.project_responses as unknown as { count: number }[])?.[0]?.count ?? 0), 0);

  const firmReplied = (quotes ?? []).some((q) => ((q.quote_messages ?? []) as { sender_id: string }[]).some((m) => m.sender_id !== user.id));
  const steps = [
    { label: "Find firms", href: "/directory", done: (saved ?? 0) > 0 || (quotes?.length ?? 0) > 0 || (projects?.length ?? 0) > 0 },
    { label: "Request a quote or post a project", href: "/get-a-quote", done: (quotes?.length ?? 0) > 0 || (projects?.length ?? 0) > 0 },
    { label: "Compare replies", href: replies > 0 ? "/messages?tab=responses" : "/messages", done: replies > 0 || firmReplied },
    { label: "Hire and close the project", href: projects?.[0] ? `/projects/${projects[0].id}` : "/get-a-quote", done: (projects ?? []).some((p) => p.status === "closed") },
    { label: "Write a review", href: "/directory?review=1", done: (reviews?.length ?? 0) > 0 },
  ];

  return (
    <div className="space-y-10">
      <PageHead title="Buyer dashboard" intro="Projects you posted, quotes you asked for, and reviews you wrote.">
        <Link href="/get-a-quote" className="btn-primary">Post a project</Link>
      </PageHead>
      <NextSteps title="Your next steps" steps={steps} />
      <div className="grid gap-3 sm:grid-cols-4">
        <Stat label="Projects posted" value={projects?.length ?? 0} />
        <Stat label="Firm replies" value={replies} />
        <Stat label="Quote threads" value={quotes?.length ?? 0} />
        <Stat label="Saved firms" value={saved ?? 0} />
      </div>

      <section>
        <h2 className="font-display text-2xl">Your projects</h2>
        <ul className="mt-3 space-y-2 text-sm">
          {(projects ?? []).map((p) => {
            const n = (p.project_responses as unknown as { count: number }[])?.[0]?.count ?? 0;
            return (
              <li key={p.id} className="card group relative flex flex-wrap items-center justify-between gap-3 p-4 transition-colors hover:border-brand">
                <span>
                  {/* The link's ::after covers the whole card, so the entire row opens the project. */}
                  <Link href={`/projects/${p.id}`} className="font-medium after:absolute after:inset-0 after:rounded-[inherit] group-hover:text-brand">{p.title}</Link>{" "}
                  <span className="text-muted">· {p.budget} · {new Date(p.created_at).toLocaleDateString("en-GB")}</span>
                </span>
                <span className="flex items-center gap-3 text-xs">
                  {n > 0 && <span className="font-medium text-good">{n} {n === 1 ? "reply" : "replies"}</span>}
                  <span className="inline-flex items-center gap-1.5 text-muted">
                    <span aria-hidden className={`size-2 rounded-full ${p.status === "open" ? "bg-good" : "bg-muted"}`} />
                    {p.status === "open" ? "Open" : "Closed"}
                  </span>
                  <span aria-hidden className="text-sm font-medium text-brand">View project →</span>
                </span>
              </li>
            );
          })}
          {!projects?.length && <li className="card p-6 text-muted">No projects yet. <Link href="/get-a-quote" className="text-brand underline">Post a project and get matched</Link>.</li>}
        </ul>
      </section>

      <section id="messages" className="scroll-mt-32">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-2xl">Latest conversations</h2>
          <Link href="/messages" className="text-sm text-brand underline underline-offset-4">Open inbox</Link>
        </div>
        <ul className="mt-3 divide-y divide-line rounded-xl border border-line bg-card text-sm">
          {(quotes ?? []).slice(0, 3).map((q) => {
            const prov = q.providers as unknown as { name: string; slug: string } | null;
            const msgs = (q.quote_messages ?? []) as { created_at: string; sender_id: string }[];
            const last = msgs.sort((a, b) => a.created_at.localeCompare(b.created_at)).at(-1);
            const waiting = last && last.sender_id !== user.id;
            return (
              <li key={q.id}>
                <Link href={`/quotes/${q.id}`} className="flex items-center gap-4 p-4 hover:bg-surface">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-surface font-medium text-brand" aria-hidden>{prov?.name?.[0]}</span>
                  <span className="min-w-0 flex-1"><span className="block font-medium">{prov?.name}</span><span className="block truncate text-muted">{q.message}</span></span>
                  {waiting && <span className="rounded-full bg-brand px-2 text-xs font-medium text-brand-ink">New reply</span>}
                </Link>
              </li>
            );
          })}
          {!quotes?.length && <li className="p-6 text-muted">No conversations yet. Ask a firm for a quote from its profile.</li>}
        </ul>
      </section>

      <section>
        <h2 className="font-display text-2xl">Reviews you wrote</h2>
        <ul className="mt-3 space-y-2 text-sm">
          {(reviews ?? []).map((r) => {
            const prov = r.providers as unknown as { name: string; slug: string } | null;
            return (
              <li key={r.id} className="card flex justify-between gap-3 p-4">
                <span>{r.project_title}, <Link href={`/provider/${prov?.slug}`} className="text-brand">{prov?.name}</Link></span>
                <span className="chip">{r.status === "pending" ? "in our check" : r.status}</span>
              </li>
            );
          })}
          {!reviews?.length && <li className="card p-6 text-muted">You haven&apos;t reviewed a firm yet. <Link href="/directory?review=1" className="text-brand underline">Write a review</Link>.</li>}
        </ul>
      </section>
      {!firm && (
        <section className="card flex flex-wrap items-center justify-between gap-6 p-6 sm:p-8">
          <div className="max-w-xl">
            <h2 className="font-display text-2xl">Run a service firm? List it free.</h2>
            <p className="mt-2 text-muted">Five short steps. Our team checks every listing before it goes live. You keep this buyer dashboard too.</p>
          </div>
          <a href="/list-your-firm" className="btn-primary">List your firm</a>
        </section>
      )}
    </div>
  );
}
