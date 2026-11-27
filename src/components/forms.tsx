"use client";

import { useActionState } from "react";
import { requestQuote, signIn, submitReview, type FormState } from "@/app/actions";

function Status({ state }: { state: FormState }) {
  if (state?.error) return <p role="alert" className="text-sm text-bad">{state.error}</p>;
  if (state?.notice) return <p role="status" className="rounded-lg bg-good/10 p-3 text-sm text-good">{state.notice}</p>;
  return null;
}

export function QuoteForm({ providerId, providerName }: { providerId: string; providerName: string }) {
  const [state, action, pending] = useActionState(requestQuote, undefined);
  if (state?.ok) {
    return (
      <div className="rounded-lg bg-good/10 p-4 text-sm text-good">
        {state.id ? (
          <>Request sent. {providerName}&apos;s reply will appear in your inbox. <a href={`/quotes/${state.id}`} className="font-medium underline">Open the conversation</a></>
        ) : (
          <>Request sent. {providerName} will reply by email. <a href="/login" className="underline">Sign in</a> next time to keep the conversation in your inbox.</>
        )}
      </div>
    );
  }
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="provider_id" value={providerId} />
      <div className="grid gap-3 sm:grid-cols-2">
        <div><label className="label" htmlFor="q-name">Your name</label><input id="q-name" name="name" required className="input" /></div>
        <div><label className="label" htmlFor="q-email">Work email</label><input id="q-email" name="email" type="email" required className="input" /></div>
        <div><label className="label" htmlFor="q-company">Company</label><input id="q-company" name="company" className="input" /></div>
        <div>
          <label className="label" htmlFor="q-budget">Budget</label>
          <select id="q-budget" name="budget" className="input">
            <option>Under $10k</option><option>$10k–$50k</option><option>$50k–$200k</option><option>$200k+</option>
          </select>
        </div>
      </div>
      <div>
        <label className="label" htmlFor="q-timeline">Start</label>
        <select id="q-timeline" name="timeline" className="input">
          <option>As soon as possible</option><option>Within 1 month</option><option>1–3 months</option><option>Just exploring</option>
        </select>
      </div>
      <div><label className="label" htmlFor="q-msg">Project brief</label><textarea id="q-msg" name="message" rows={4} required className="input" /></div>
      <Status state={state} />
      <button disabled={pending} className="btn-primary w-full">{pending ? "Sending…" : "Send request"}</button>
    </form>
  );
}

function RatingInput({ name, label }: { name: string; label: string }) {
  return (
    <fieldset className="flex items-center justify-between gap-3">
      <legend className="sr-only">{label}</legend>
      <span className="text-sm">{label}</span>
      <span className="flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className="cursor-pointer">
            <input type="radio" name={name} value={n} required className="peer sr-only" />
            <span className="press grid size-11 place-items-center rounded-md border border-line text-base transition-[transform,background-color,color,border-color] duration-150 ease-[var(--ease-out)] active:scale-[0.94] peer-checked:border-brand peer-checked:bg-brand peer-checked:text-brand-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand">
              {n}
            </span>
          </label>
        ))}
      </span>
    </fieldset>
  );
}

export function ReviewForm({ providerId, slug, defaultName, project }: { providerId: string; slug: string; defaultName?: string; project?: { id: string; title: string; budget: number | null } }) {
  const [state, action, pending] = useActionState(submitReview, undefined);
  return (
    <form action={action} className="space-y-6">
      <input type="hidden" name="provider_id" value={providerId} />
      <input type="hidden" name="slug" value={slug} />
      {project && <input type="hidden" name="portfolio_item_id" value={project.id} />}
      <section className="card grid gap-3 p-5 sm:grid-cols-2">
        <h2 className="font-semibold sm:col-span-2">About you</h2>
        <div><label className="label" htmlFor="r-name">Name (shown as first name + initial)</label><input id="r-name" name="reviewer_name" defaultValue={defaultName} required className="input" /></div>
        <div><label className="label" htmlFor="r-title">Job title</label><input id="r-title" name="reviewer_title" className="input" /></div>
        <div className="sm:col-span-2"><label className="label" htmlFor="r-co">Company</label><input id="r-co" name="reviewer_company" required className="input" /></div>
      </section>
      <section className="card grid gap-3 p-5 sm:grid-cols-3">
        <h2 className="font-semibold sm:col-span-3">The project</h2>
        <div className="sm:col-span-3"><label className="label" htmlFor="r-pt">Project title</label><input id="r-pt" name="project_title" required className="input" defaultValue={project?.title} /></div>
        <div><label className="label" htmlFor="r-b">Budget (USD)</label><input id="r-b" name="project_budget" type="number" min={0} className="input" /></div>
        <div><label className="label" htmlFor="r-m">Duration (months)</label><input id="r-m" name="project_months" type="number" min={1} max={120} className="input" /></div>
      </section>
      <section className="card space-y-3 p-5">
        <h2 className="font-semibold">Ratings</h2>
        <RatingInput name="rating_quality" label="Quality of work" />
        <RatingInput name="rating_schedule" label="Kept to schedule" />
        <RatingInput name="rating_cost" label="Value for cost" />
        <RatingInput name="rating_refer" label="Would refer them" />
      </section>
      <section className="card space-y-3 p-5">
        <div><label className="label" htmlFor="r-bg">What did you need, and why did you pick them?</label><textarea id="r-bg" name="background" rows={4} minLength={40} required className="input" /></div>
        <div><label className="label" htmlFor="r-out">How did it go? Results, what worked, what didn&apos;t.</label><textarea id="r-out" name="outcome" rows={4} minLength={40} required className="input" /></div>
      </section>
      <p className="text-sm text-muted">A person on our team checks every review before it is published. We may contact you to confirm you worked with this firm.</p>
      <Status state={state} />
      <button disabled={pending} className="btn-primary">{pending ? "Submitting…" : "Submit for review"}</button>
    </form>
  );
}

export function AuthForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(signIn, undefined);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="next" value={next ?? ""} />
      <div><label className="label" htmlFor="a-name">Full name (new accounts)</label><input id="a-name" name="full_name" className="input" /></div>
      <div><label className="label" htmlFor="a-email">Email</label><input id="a-email" name="email" type="email" required className="input" /></div>
      <div><label className="label" htmlFor="a-pw">Password</label><input id="a-pw" name="password" type="password" minLength={8} required className="input" /></div>
      <Status state={state} />
      <div className="flex gap-2">
        <button name="mode" value="signin" disabled={pending} className="btn-primary flex-1">Sign in</button>
        <button name="mode" value="signup" disabled={pending} className="btn-ghost flex-1">Create account</button>
      </div>
    </form>
  );
}
