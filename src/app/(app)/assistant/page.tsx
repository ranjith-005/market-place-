import { AssistantChat } from "@/components/assistant";

export const metadata = { title: "Assistant" };

export default function AssistantPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="font-display text-3xl">Ask the Vettd assistant</h1>
      <p className="mb-6 mt-1 text-muted">It searches the directory for you and links every firm it mentions. It never ranks a firm higher because it&apos;s sponsored.</p>
      <div className="card p-5"><AssistantChat /></div>
    </div>
  );
}
