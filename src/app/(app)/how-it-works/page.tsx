import Link from "next/link";
import { BRAND } from "@/lib/brand";

export const metadata = { title: "How it works", description: `How buyers find firms and how firms get found on ${BRAND.name}.` };

type Step = { title: string; body: string; href: string; cta: string };

const BUYERS: Step[] = [
  { title: "Find firms", body: "Search the directory, filter by service, budget, rate and location, or ask the assistant. Save firms to your shortlist and compare up to three side by side.", href: "/directory", cta: "Open the directory" },
  { title: "Request a quote, or post a project", body: "Ask one firm for a quote from its profile, or post a project and we match firms to your brief. You choose which three firms see it.", href: "/get-a-quote", cta: "Post a project" },
  { title: "Compare replies in your inbox", body: "Every reply lands in one inbox. Reply to a firm and the conversation continues there.", href: "/messages", cta: "Open your inbox" },
  { title: "Hire and close the project", body: "Pick a firm and close the project so other firms stop replying.", href: "/dashboard/buyer", cta: "Buyer dashboard" },
  { title: "Write a review", body: "Tell other buyers how it went. A person reads every review before it is published and counts toward the firm's score.", href: "/directory?review=1", cta: "Write a review" },
];

const FIRMS: Step[] = [
  { title: "List your firm", body: "Five short steps: company, project size and rate, locations, services and contact. Save and come back at any time.", href: "/list-your-firm", cta: "List your firm" },
  { title: "We check and approve it", body: "Our team reviews every new listing, usually within two working days. Your dashboard shows the status.", href: "/dashboard", cta: "Firm dashboard" },
  { title: "Complete your profile", body: "Services, clients, pricing, packages and team. Fuller profiles get more quote requests.", href: "/dashboard/profile", cta: "Edit profile" },
  { title: "Add case studies and ask for reviews", body: "Add a case study from a document, a web page or by hand, then send the client its review link. Reviews are 100% of your score.", href: "/dashboard/projects", cta: "Case studies" },
  { title: "Answer buyers", body: "Quote requests, project invitations and conversations all arrive in your inbox. Reply quickly to win the work.", href: "/messages", cta: "Open your inbox" },
];

export default async function HowItWorks({ searchParams }: PageProps<"/how-it-works">) {
  const { for: who } = await searchParams;
  const firms = who === "firms";
  const steps = firms ? FIRMS : BUYERS;
  const tab = "-mb-px inline-flex min-h-11 items-center border-b-2 px-4 font-medium";

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="font-display text-4xl">How {BRAND.name} works</h1>
      <p className="mt-2 text-lg text-muted">One account can buy and sell. Buyers have one dashboard, firms have one dashboard, and everyone has one inbox.</p>

      <nav aria-label="Who are you?" className="mt-8 flex gap-1 border-b border-line">
        <Link href="/how-it-works" aria-current={!firms ? "page" : undefined} className={`${tab} ${!firms ? "border-brand text-ink" : "border-transparent text-muted hover:text-ink"}`}>For buyers</Link>
        <Link href="/how-it-works?for=firms" aria-current={firms ? "page" : undefined} className={`${tab} ${firms ? "border-brand text-ink" : "border-transparent text-muted hover:text-ink"}`}>For firms</Link>
      </nav>

      <ol className="mt-8 space-y-4">
        {steps.map((s, i) => (
          <li key={s.title} className="card flex gap-5 p-5 sm:p-6">
            <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-brand font-display text-lg text-brand-ink tabular-nums">{i + 1}</span>
            <div className="min-w-0">
              <h2 className="font-display text-xl">{s.title}</h2>
              <p className="mt-1 text-muted">{s.body}</p>
              <Link href={s.href} className="mt-3 inline-block text-sm font-medium text-brand underline underline-offset-4">{s.cta} →</Link>
            </div>
          </li>
        ))}
      </ol>

      <div className="mt-10 flex flex-wrap gap-3">
        {firms ? (
          <a href="/list-your-firm" className="btn-primary">List your firm</a>
        ) : (
          <Link href="/get-a-quote" className="btn-primary">Post a project</Link>
        )}
        <Link href="/methodology" className="btn-ghost">How we rank firms</Link>
      </div>
    </div>
  );
}
