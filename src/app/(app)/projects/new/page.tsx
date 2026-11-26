import { redirect } from "next/navigation";
import { ProjectForm } from "@/components/project-form";
import { aiEnabled } from "@/lib/ai";
import { getCategories } from "@/lib/queries";
import { getUser } from "@/lib/supabase/server";

export const metadata = { title: "Post a project" };

export default async function NewProject({ searchParams }: PageProps<"/projects/new">) {
  const brief = (await searchParams).brief;
  const text = typeof brief === "string" ? brief.slice(0, 140) : "";
  const { user } = await getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/projects/new${text ? `?brief=${encodeURIComponent(text)}` : ""}`)}`);
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="font-display text-3xl">Post a project</h1>
      <p className="mb-6 mt-1 text-muted">Describe the work once. We shortlist firms that fit, and you choose who sees it.</p>
      <ProjectForm categories={await getCategories()} aiOn={aiEnabled()} brief={text} />
    </div>
  );
}
