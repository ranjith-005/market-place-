import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ReviewForm } from "@/components/forms";
import { getUser } from "@/lib/supabase/server";

export const metadata = { title: "Write a review" };

export default async function NewReview({ searchParams }: PageProps<"/review/new">) {
  const sp = await searchParams;
  const slug = sp.provider;
  const projectId = typeof sp.project === "string" && /^[0-9a-f-]{36}$/i.test(sp.project) ? sp.project : null;
  if (typeof slug !== "string") notFound();
  const { supabase, user, profile } = await getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/review/new?provider=${slug}${projectId ? `&project=${projectId}` : ""}`)}`);
  const { data: p } = await supabase.from("providers").select("id, name, slug").eq("slug", slug).maybeSingle();
  if (!p) notFound();
  const { data: project } = projectId
    ? await supabase.from("portfolio_items").select("id, title, budget").eq("id", projectId).eq("provider_id", p.id).maybeSingle()
    : { data: null };
  return (
    <div className="mx-auto max-w-2xl">
      <Link href={`/provider/${p.slug}`} className="text-sm text-muted">← {p.name}</Link>
      <h1 className="mt-2 font-display text-3xl font-semibold">Review {p.name}</h1>
      <p className="mb-6 mt-1 text-muted">Only clients who worked with this firm in the last two years should review it.</p>
      <ReviewForm providerId={p.id} slug={p.slug} defaultName={profile?.full_name ?? undefined} project={project ?? undefined} />
    </div>
  );
}
