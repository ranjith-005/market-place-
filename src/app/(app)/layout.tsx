import type { Metadata } from "next";
import { Schibsted_Grotesk } from "next/font/google";
import Link from "next/link";
import { AssistantWidget } from "@/components/assistant";
import { ModeSwitch } from "@/components/mode-switch";
import { UserMenu } from "@/components/user-menu";
import { BRAND } from "@/lib/brand";
import { getUser } from "@/lib/supabase/server";
import "./globals.css";

const schibsted = Schibsted_Grotesk({ variable: "--font-schibsted", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: `${BRAND.name} — B2B service partners, vetted`, template: `%s · ${BRAND.name}` },
  description: BRAND.description,
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { supabase, user, profile } = await getUser();
  const { data: myFirm } = user ? await supabase.from("providers").select("slug").eq("owner_id", user.id).maybeSingle() : { data: null };
  return (
    <html lang="en">
      <body className={`${schibsted.variable} antialiased`}>
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-30 btn-ghost">
          Skip to content
        </a>
        <header className="sticky top-0 z-20">
          {/* top bar: account and quick links, dark teal */}
          <div className="bg-head text-head-ink">
            <nav aria-label="Account" className="mx-auto flex h-11 max-w-6xl items-center justify-end gap-1 px-4 text-sm sm:gap-2">
              <form action="/directory" className="mr-auto hidden md:block" role="search">
                <label htmlFor="top-q" className="sr-only">Search firms</label>
                <input id="top-q" name="q" placeholder="Search" className="h-8 w-56 rounded-full border border-head-ink/40 bg-transparent px-4 text-sm text-head-ink placeholder:text-head-ink/70 outline-none focus:border-head-ink" />
              </form>
              <Link href="/directory?review=1" className="hidden min-h-9 items-center px-2 hover:underline sm:inline-flex">Write a review</Link>
              {myFirm ? (
                <ModeSwitch />
              ) : (
                <a href="/list-your-firm" className="hidden min-h-9 items-center px-2 hover:underline sm:inline-flex">List your firm</a>
              )}
              {profile?.role === "admin" && (
                <>
                  <Link href="/admin/reviews" className="hidden min-h-9 items-center px-2 hover:underline md:inline-flex">Moderation</Link>
                  <Link href="/admin/sponsors" className="hidden min-h-9 items-center px-2 hover:underline md:inline-flex">Sponsors</Link>
                </>
              )}
              {profile && (
                <Link href="/shortlist" aria-label="Shortlist" className="grid size-9 place-items-center rounded-full hover:bg-white/10">
                  <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden><path d="M6 3h12v18l-6-4-6 4z" /></svg>
                </Link>
              )}
              {profile && (
                <Link href="/messages" aria-label="Messages" className="grid size-9 place-items-center rounded-full hover:bg-white/10">
                  <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden><path d="M4 4h16v12H8l-4 4zM8 9h8M8 12h5" /></svg>
                </Link>
              )}
              {profile ? (
                <UserMenu name={profile.full_name ?? user?.email ?? "Account"} hasFirm={Boolean(myFirm)} firmSlug={myFirm?.slug} />
              ) : (
                <Link href="/login" className="inline-flex min-h-9 items-center gap-2 px-2 underline-offset-4 hover:underline">
                  <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden><circle cx="12" cy="12" r="9" /><circle cx="12" cy="10" r="3" /><path d="M6.5 18.5a6.5 6.5 0 0 1 11 0" /></svg>
                  Sign in
                </Link>
              )}
            </nav>
          </div>
          {/* main bar: logo, sections, primary action, white */}
          <div className="border-b border-line bg-card">
            <nav aria-label="Main" className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4">
              <Link href="/" className="font-display text-2xl font-bold text-head">{BRAND.name}</Link>
              <div className="ml-auto hidden items-center gap-6 text-[15px] font-semibold text-ink lg:flex">
                <Link href="/directory" className="hover:text-brand">Directory</Link>
                <Link href="/assistant" className="hover:text-brand">Assistant</Link>
                <Link href="/compare" className="hover:text-brand">Compare</Link>
                <Link href="/methodology" className="hover:text-brand">How we rank</Link>
                <Link href="/how-it-works" className="hover:text-brand">How it works</Link>
              </div>
              <span className="hidden h-8 w-px bg-line lg:block" aria-hidden />
              <Link href="/get-a-quote" className="btn-primary ml-auto lg:ml-0">Post a project</Link>
            </nav>
          </div>
        </header>
        <main id="main" className="mx-auto max-w-6xl px-4 py-10">{children}</main>
        <AssistantWidget />
        <footer className="mt-16 border-t border-line">
          <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-4 px-4 py-8 text-sm text-muted">
            <p>© 2026 {BRAND.name}. Listings and reviews on this build are demo data.</p>
            <div className="flex gap-4">
              <Link href="/how-it-works">How it works</Link>
              <Link href="/methodology">Methodology</Link>
              <Link href="/directory">Browse firms</Link>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
