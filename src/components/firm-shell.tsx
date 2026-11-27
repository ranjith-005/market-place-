"use client";

import { usePathname } from "next/navigation";

// Wraps firm pages in the sidebar layout. The buyer dashboard is the other mode, so it renders without the firm sidebar.
export function FirmShell({ sidebar, children }: { sidebar: React.ReactNode; children: React.ReactNode }) {
  const path = usePathname();
  if (path.startsWith("/dashboard/buyer")) return <>{children}</>;
  return (
    <div className="grid gap-10 lg:grid-cols-[240px_minmax(0,1fr)]">
      {sidebar}
      <div className="min-w-0">{children}</div>
    </div>
  );
}
