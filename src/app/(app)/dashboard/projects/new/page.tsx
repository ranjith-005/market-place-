import { ProjectWizard } from "@/components/project-wizard";
import { requireFirm } from "@/lib/firm";
import { getCategories } from "@/lib/queries";

export const metadata = { title: "Add a case study" };

export default async function NewProject() {
  const { firm } = await requireFirm("/dashboard/projects/new");
  const cats = await getCategories();
  const parent = new Map(cats.filter((c) => !c.parent_id).map((c) => [c.id, c.name]));
  const options = cats.filter((c) => c.parent_id).map((c) => ({ id: c.id, name: c.name, parent: parent.get(c.parent_id!) ?? "" }));
  return <ProjectWizard categories={options} slug={firm.slug} />;
}
