import { AuthForm } from "@/components/forms";

export const metadata = { title: "Sign in" };

export default async function Login({ searchParams }: PageProps<"/login">) {
  const { next, confirm } = await searchParams;
  return (
    <div className="mx-auto max-w-sm">
      <h1 className="font-display text-3xl font-semibold">Sign in</h1>
      <p className="mb-6 mt-1 text-sm text-muted">Needed to write reviews or manage a firm. Requesting quotes doesn&apos;t need an account.</p>
      {confirm === "failed" && <p role="alert" className="mb-4 rounded-lg bg-bad/10 p-3 text-sm text-bad">That confirmation link has expired or was already used. Sign in below and we&apos;ll send a fresh one.</p>}
      <div className="card p-5"><AuthForm next={typeof next === "string" ? next : undefined} /></div>
    </div>
  );
}
