import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ReviewInterview } from "@/components/review-interview";
import { aiEnabled } from "@/lib/ai";
import { getUser } from "@/lib/supabase/server";

export const metadata = { title: "Review by chat" };

export default async function InterviewPage({ searchParams }: PageProps<"/review/interview">) {
  const slug = (await searchParams).provider;
  if (typeof slug !== "string") notFound();
  const { supabase, user, profile } = await getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/review/interview?provider=${slug}`)}`);
  const { data: p } = await supabase.from("providers").select("id, name, slug").eq("slug", slug).maybeSingle();
  if (!p) notFound();
  return (
    <div className="mx-auto max-w-2xl">
      <Link href={`/provider/${p.slug}`} className="text-sm text-muted">← {p.name}</Link>
      <h1 className="mt-2 font-display text-3xl">Review {p.name} by chat</h1>
      <p className="mb-6 mt-1 text-muted">
        Answer a few questions and we&apos;ll write the review from your words. You check it before it&apos;s sent.{" "}
        <Link href={`/review/new?provider=${p.slug}`} className="underline">Use the form instead</Link>
      </p>
      {aiEnabled() ? (
        <ReviewInterview providerId={p.id} slug={p.slug} firm={p.name} defaultName={profile?.full_name ?? undefined} />
      ) : (
        <p className="card p-6 text-muted">The chat review needs an Anthropic API key on this server. Please use the review form for now.</p>
      )}
    </div>
  );
}
