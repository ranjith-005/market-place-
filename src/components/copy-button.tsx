"use client";

import { useState } from "react";

// Copies text (a relative path becomes a full URL on this site) and confirms in place.
export function CopyButton({ text, label = "Copy link" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="btn-ghost"
      onClick={async () => {
        const value = text.startsWith("/") ? window.location.origin + text : text;
        try { await navigator.clipboard.writeText(value); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { /* clipboard blocked: the text stays visible to copy by hand */ }
      }}
    >
      <span aria-live="polite">{copied ? "Copied" : label}</span>
    </button>
  );
}
