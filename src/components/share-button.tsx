"use client";

import { useState } from "react";

export function ShareButton() {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="btn-ghost"
      onClick={async () => {
        try {
          if (navigator.share) await navigator.share({ url: location.href, title: document.title });
          else {
            await navigator.clipboard.writeText(location.href);
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
          }
        } catch {
          /* share sheet dismissed */
        }
      }}
    >
      {copied ? "Link copied" : "Share"}
    </button>
  );
}
