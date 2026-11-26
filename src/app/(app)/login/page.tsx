import { AuthForm } from "@/components/forms";

export const metadata = { title: "Sign in" };

export default async function Login({ searchParams }: PageProps<"/login">) {
  const next = (await searchParams).next;
  return (
    <div className="mx-auto max-w-sm">
      <h1 className="font-display text-3xl font-semibold">Sign in</h1>
      <p className="mb-6 mt-1 text-sm text-muted">Needed to write reviews or manage a firm. Requesting quotes doesn&apos;t need an account.</p>
      <div className="card p-5"><AuthForm next={typeof next === "string" ? next : undefined} /></div>
    </div>
  );
}
