import "server-only";
import { aiEnabled, summarizeReviews, type ReviewSummary } from "@/lib/ai";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { Review } from "@/lib/types";

/**
 * Returns the cached AI summary of a firm's reviews, regenerating it when the review count changed.
 * Needs at least 3 reviews; returns null when AI or the service key is not configured.
 */
export async function getReviewSummary(providerId: string, firm: string, reviews: Review[]) {
  if (reviews.length < 3) return null;
  const supabase = await createClient();
  const { data: cached } = await supabase
    .from("review_summaries")
    .select("summary, review_count")
    .eq("provider_id", providerId)
    .maybeSingle();
  if (cached && cached.review_count === reviews.length) return cached.summary as ReviewSummary;

  const admin = createAdminClient();
  if (!aiEnabled() || !admin) return (cached?.summary as ReviewSummary) ?? null;
  try {
    const summary = await summarizeReviews(
      firm,
      reviews.slice(0, 30).map((r) => ({ overall: Number(r.overall), background: r.background, outcome: r.outcome })),
    );
    if (!summary) return null;
    await admin.from("review_summaries").upsert({ provider_id: providerId, summary, review_count: reviews.length, updated_at: new Date().toISOString() });
    return summary;
  } catch (e) {
    console.error("review summary failed", e);
    return (cached?.summary as ReviewSummary) ?? null;
  }
}
