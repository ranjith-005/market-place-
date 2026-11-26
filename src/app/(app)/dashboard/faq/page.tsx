import Link from "next/link";
import { PageHead } from "@/components/dash-charts";
import { requireFirm } from "@/lib/firm";

export const metadata = { title: "Provider FAQs" };

const FAQ: [string, React.ReactNode][] = [
  ["How is my score calculated?", <>Only from your published client reviews: the average rating, how many there are (up to a cap), and how recent they are, over the last 24 months. The full formula is on <Link href="/methodology" className="text-brand underline">How we rank</Link>.</>],
  ["Does paying for a sponsored slot help my rank?", "No. A sponsored card is shown above the ranked list with a clear label. Your score and your place in the list stay exactly the same."],
  ["How long does the profile review take?", "Usually two working days. We check that the website works and the company exists. Until then your profile isn't shown in the directory."],
  ["Why isn't a review showing yet?", "Every review is read by a person before it's published. We may contact the reviewer to confirm they worked with you; those reviews get a Verified mark."],
  ["Can I remove a bad review?", "Not unless it breaks our rules (it's fake, abusive, or about another firm). You can always post a public reply, and buyers read replies."],
  ["Why am I not in a directory I offer?", "A service needs 10% or more of your service split for you to be listed in it. Change the split in Edit profile, step 5."],
  ["Who sees my admin phone number?", "Only our team. Buyers see your sales email, website and scheduling link."],
  ["Where do quote requests go?", "To your sales email and to Leads in this dashboard. Buyers who were signed in can also message you; see Messages."],
];

export default async function Faq() {
  await requireFirm("/dashboard/faq");
  return (
    <div>
      <PageHead title="Provider FAQs" intro="Straight answers about ranking, reviews and your profile." />
      <div className="divide-y divide-line rounded-xl border border-line bg-card">
        {FAQ.map(([q, a]) => (
          <details key={q} className="group p-5">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium [&::-webkit-details-marker]:hidden">
              {q}<span className="text-lg text-muted transition-transform duration-200 group-open:rotate-45" aria-hidden>+</span>
            </summary>
            <div className="mt-3 text-sm text-muted">{a}</div>
          </details>
        ))}
      </div>
      <p className="mt-6 text-sm text-muted">Still stuck? Write to <a href="mailto:support@vettd.example" className="text-brand underline">support@vettd.example</a>.</p>
    </div>
  );
}
