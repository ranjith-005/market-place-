import Link from "next/link";

export type InboxTab = "conversations" | "invitations" | "responses";

// The one inbox: every message-like thing lives under these tabs.
// Project invitations (firms) render on /dashboard/inquiries so firms keep their reply and archive tools.
export function InboxTabs({ active, isFirm, counts }: { active: InboxTab; isFirm: boolean; counts?: Partial<Record<InboxTab, number>> }) {
  const tabs: { id: InboxTab; label: string; href: string }[] = [
    { id: "conversations", label: "Conversations", href: "/messages" },
    ...(isFirm ? [{ id: "invitations" as const, label: "Project invitations", href: "/dashboard/inquiries" }] : []),
    { id: "responses", label: "Responses to my projects", href: "/messages?tab=responses" },
  ];
  return (
    <div>
      <h1 className="font-display text-4xl">Inbox</h1>
      <nav aria-label="Inbox" className="mt-4 flex gap-1 overflow-x-auto border-b border-line">
        {tabs.map((t) => {
          const on = t.id === active;
          const n = counts?.[t.id];
          return (
            <Link key={t.id} href={t.href} aria-current={on ? "page" : undefined}
              className={`-mb-px inline-flex min-h-11 shrink-0 items-center gap-2 border-b-2 px-3 text-sm font-medium ${on ? "border-brand text-ink" : "border-transparent text-muted hover:text-ink"}`}>
              {t.label}
              {n ? <span className="rounded-full bg-brand px-2 text-xs text-brand-ink tabular-nums">{n}</span> : null}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
