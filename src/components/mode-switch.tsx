"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// Firm owners work in two modes: buying (their own projects) and selling (their firm). Shown only to owners.
export function ModeSwitch() {
  const path = usePathname();
  const firm = path.startsWith("/dashboard") && !path.startsWith("/dashboard/buyer");
  const base = "inline-flex min-h-8 items-center rounded-full px-3 text-[13px] font-semibold";
  return (
    <div role="group" aria-label="Mode" className="hidden items-center gap-0.5 rounded-full border border-head-ink/30 p-0.5 sm:inline-flex">
      <Link href="/dashboard/buyer" aria-current={!firm ? "page" : undefined}
        className={`${base} ${!firm ? "bg-head-ink text-head" : "hover:bg-white/10"}`}>Buying</Link>
      <Link href="/dashboard" aria-current={firm ? "page" : undefined}
        className={`${base} ${firm ? "bg-head-ink text-head" : "hover:bg-white/10"}`}>Your firm</Link>
    </div>
  );
}
