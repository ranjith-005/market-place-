"use client";

import { useActionState } from "react";
import { saveProvider } from "@/app/actions";
import type { Category } from "@/lib/types";
import { RATES, TEAM_SIZES } from "@/lib/types";

type Initial = Partial<{
  id: string; name: string; tagline: string; description: string; website: string; hq_city: string;
  hq_country: string; team_size: string; hourly_rate: string; min_project: number; founded: number; category_id: number;
}>;

export function ProviderForm({ categories, initial = {} }: { categories: Category[]; initial?: Initial }) {
  const [state, action, pending] = useActionState(saveProvider, undefined);
  const children = categories.filter((c) => c.parent_id !== null);
  return (
    <form action={action} className="card grid gap-4 p-5 sm:grid-cols-2">
      {initial.id && <input type="hidden" name="id" value={initial.id} />}
      <div className="sm:col-span-2"><label className="label" htmlFor="f-name">Firm name</label><input id="f-name" name="name" defaultValue={initial.name} required className="input" /></div>
      <div className="sm:col-span-2"><label className="label" htmlFor="f-tag">Tagline</label><input id="f-tag" name="tagline" defaultValue={initial.tagline} className="input" /></div>
      <div className="sm:col-span-2"><label className="label" htmlFor="f-desc">Description</label><textarea id="f-desc" name="description" rows={4} defaultValue={initial.description} className="input" /></div>
      <div><label className="label" htmlFor="f-web">Website</label><input id="f-web" name="website" type="url" placeholder="https://" defaultValue={initial.website} className="input" /></div>
      <div>
        <label className="label" htmlFor="f-cat">Main service</label>
        <select id="f-cat" name="category_id" defaultValue={initial.category_id} required className="input">
          {children.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <div><label className="label" htmlFor="f-city">HQ city</label><input id="f-city" name="hq_city" defaultValue={initial.hq_city} className="input" /></div>
      <div><label className="label" htmlFor="f-country">HQ country</label><input id="f-country" name="hq_country" defaultValue={initial.hq_country} className="input" /></div>
      <div>
        <label className="label" htmlFor="f-team">Team size</label>
        <select id="f-team" name="team_size" defaultValue={initial.team_size} className="input">{TEAM_SIZES.map((t) => <option key={t}>{t}</option>)}</select>
      </div>
      <div>
        <label className="label" htmlFor="f-rate">Hourly rate (USD)</label>
        <select id="f-rate" name="hourly_rate" defaultValue={initial.hourly_rate} className="input">{RATES.map((r) => <option key={r}>{r}</option>)}</select>
      </div>
      <div><label className="label" htmlFor="f-min">Minimum project (USD)</label><input id="f-min" name="min_project" type="number" min={0} defaultValue={initial.min_project ?? 5000} required className="input" /></div>
      <div><label className="label" htmlFor="f-founded">Founded</label><input id="f-founded" name="founded" type="number" min={1900} max={2100} defaultValue={initial.founded} className="input" /></div>
      {state?.error && <p role="alert" className="text-sm text-bad sm:col-span-2">{state.error}</p>}
      <button disabled={pending} className="btn-primary sm:col-span-2">{pending ? "Saving…" : "Save profile"}</button>
    </form>
  );
}
