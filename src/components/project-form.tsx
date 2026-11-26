"use client";

import { useActionState } from "react";
import { createProject } from "@/app/actions-parity";
import type { Category } from "@/lib/types";

export function ProjectForm({ categories, aiOn, brief = "" }: { categories: Category[]; aiOn: boolean; brief?: string }) {
  const [state, action, pending] = useActionState(createProject, undefined);
  const groups = categories.filter((c) => c.parent_id === null);
  return (
    <form action={action} className="card space-y-4 p-5">
      <div>
        <label className="label" htmlFor="p-title">Project title</label>
        <input id="p-title" name="title" required maxLength={140} className="input" defaultValue={brief.slice(0, 140)} placeholder="New booking app for our clinics" />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className="label" htmlFor="p-cat">Service</label>
          <select id="p-cat" name="category_id" required className="input">
            {groups.map((g) => (
              <optgroup key={g.id} label={g.name}>
                {categories.filter((c) => c.parent_id === g.id).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </optgroup>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="p-budget">Budget</label>
          <select id="p-budget" name="budget" className="input">
            <option>Under $10k</option><option>$10k–$50k</option><option>$50k–$200k</option><option>$200k+</option>
          </select>
        </div>
        <div>
          <label className="label" htmlFor="p-time">Start</label>
          <select id="p-time" name="timeline" className="input">
            <option>As soon as possible</option><option>Within 1 month</option><option>1–3 months</option><option>Just exploring</option>
          </select>
        </div>
      </div>
      <div>
        <label className="label" htmlFor="p-desc">Brief</label>
        <textarea id="p-desc" name="description" rows={6} minLength={40} required className="input"
          placeholder="What you need built or done, who it's for, what success looks like, any tools you already use." />
      </div>
      {state?.error && <p role="alert" className="text-sm text-bad">{state.error}</p>}
      <button disabled={pending} className="btn-primary">{pending ? "Matching firms…" : "Post project and find matches"}</button>
      <p className="text-sm text-muted">
        {aiOn
          ? "SmartMatch reads your brief and picks up to five firms that fit, with a reason for each."
          : "Matches use budget, service and Vettd score. Add an Anthropic API key to turn on AI matching."}{" "}
        Nothing is sent to firms until you invite them.
      </p>
    </form>
  );
}
