import { BRAND } from "@/lib/brand";

export const metadata = { title: "How we rank" };

export default function Methodology() {
  return (
    <article className="mx-auto max-w-2xl space-y-6">
      <h1 className="font-display text-4xl font-semibold">How {BRAND.name} ranks firms</h1>
      <p className="text-muted">
        Every firm gets a score out of 100 from its published reviews only. Here is the full formula. Nothing
        else feeds into it, and paying for a sponsored slot can&apos;t change it.
      </p>
      <div className="card space-y-4 p-6">
        <div>
          <h2 className="font-semibold">50 points: rating, adjusted for review count</h2>
          <p className="text-sm text-muted">
            We average the overall ratings, then mix in five imaginary 4.0 reviews. This stops one 5-star review
            from beating twenty 4.8s. <code>(5 × 4.0 + sum of ratings) ÷ (5 + number of reviews)</code>, scaled to 50.
          </p>
        </div>
        <div>
          <h2 className="font-semibold">30 points: verified review volume</h2>
          <p className="text-sm text-muted">
            Grows on a log curve, so the first verified reviews count most. 50 verified reviews earn the full 30.
          </p>
        </div>
        <div>
          <h2 className="font-semibold">20 points: recency</h2>
          <p className="text-sm text-muted">The share of a firm&apos;s reviews written in the last 24 months.</p>
        </div>
        <p className="text-sm text-muted">
          On a service page, firms get a small bonus for how much of their work is in that service
          (0.05 points per percent of focus).
        </p>
      </div>
      <h2 className="font-display text-2xl font-semibold">Sponsored placement</h2>
      <p className="text-muted">
        Firms can pay for a sponsored slot. Sponsored firms appear in a strip marked &ldquo;Sponsored&rdquo; above the ranked list, at
        most three per page. Sponsorship never changes a firm&apos;s score, its rank, the leaders matrix, its Certified badge or what the
        assistant recommends.
      </p>
      <h2 className="font-display text-2xl font-semibold">Badges</h2>
      <ul className="list-disc space-y-2 pl-5 text-muted">
        <li><strong>Certified</strong>: earned automatically with 3 or more client-confirmed reviews in the last 24 months averaging 4.0 or higher.</li>
        <li><strong>Verified</strong> and <strong>Premier verified</strong>: the firm passed a business registration check; Premier also has 3+ verified reviews.</li>
      </ul>
      <h2 className="font-display text-2xl font-semibold">How reviews are checked</h2>
      <ul className="list-disc space-y-2 pl-5 text-muted">
        <li>Reviewers sign in, and each review goes to a moderation queue. A person reads it before it is published.</li>
        <li>Each client company can review a firm once. Firms can&apos;t review themselves.</li>
        <li>A <strong>Verified client</strong> badge means we confirmed the reviewer worked with the firm.</li>
        <li>Firms can reply publicly but can&apos;t edit or remove reviews.</li>
      </ul>
    </article>
  );
}
