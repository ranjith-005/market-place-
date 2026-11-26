import { DirectoryView } from "@/components/directory-view";

export const metadata = { title: "Directory" };

export default async function Page({ searchParams }: PageProps<"/directory">) {
  return <DirectoryView sp={await searchParams} />;
}
