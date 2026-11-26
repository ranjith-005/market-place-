import { notFound } from "next/navigation";
import { DirectoryView } from "@/components/directory-view";
import { getCategories } from "@/lib/queries";

export async function generateMetadata({ params }: PageProps<"/directory/[category]">) {
  const { category } = await params;
  const c = (await getCategories()).find((x) => x.slug === category);
  return { title: c ? `Top ${c.name} firms` : "Directory" };
}

export default async function Page({ params, searchParams }: PageProps<"/directory/[category]">) {
  const { category } = await params;
  if (!(await getCategories()).some((c) => c.slug === category)) notFound();
  return <DirectoryView category={category} sp={await searchParams} />;
}
