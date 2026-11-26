import { deletePackage, savePackage } from "@/app/actions-parity";
import { PageHead } from "@/components/dash-charts";
import { money } from "@/components/ui";
import { requireFirm } from "@/lib/firm";

export const metadata = { title: "Packages" };

export default async function Packages() {
  const { supabase, firm } = await requireFirm("/dashboard/packages");
  const { data: packages } = await supabase.from("provider_packages").select("*").eq("provider_id", firm.id).order("position");

  return (
    <div>
      <PageHead title="Packages" intro="Fixed-scope offers with a starting price, shown on your profile. They answer the first question buyers ask: roughly what does it cost?" />
      <form action={savePackage} className="card grid gap-4 p-5 sm:grid-cols-5 sm:items-end">
        <input type="hidden" name="provider_id" value={firm.id} />
        <div className="sm:col-span-2"><label className="label" htmlFor="pk-name">Package name</label><input id="pk-name" name="name" required className="input" placeholder="Discovery sprint" /></div>
        <div><label className="label" htmlFor="pk-price">From (USD)</label><input id="pk-price" name="price_from" type="number" min={0} required className="input" /></div>
        <div><label className="label" htmlFor="pk-dur">Length</label><input id="pk-dur" name="duration" className="input" placeholder="2 weeks" /></div>
        <button className="btn-primary">Add package</button>
      </form>
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {(packages ?? []).map((pk: { id: string; name: string; price_from: number; duration: string | null; includes: string | null }) => (
          <article key={pk.id} className="card flex flex-col p-5">
            <h2 className="font-display text-xl">{pk.name}</h2>
            <p className="mt-2 font-display text-3xl tabular-nums">from {money(pk.price_from)}</p>
            {pk.duration && <p className="text-sm text-muted">{pk.duration}</p>}
            {pk.includes ? <p className="mt-3 flex-1 text-sm">{pk.includes}</p> : <div className="flex-1" />}
            <form action={deletePackage} className="mt-4"><input type="hidden" name="id" value={pk.id} /><button className="text-sm text-muted hover:text-bad">Remove</button></form>
          </article>
        ))}
        {!packages?.length && <p className="text-muted">No packages yet.</p>}
      </div>
    </div>
  );
}
