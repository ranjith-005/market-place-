import type { Metadata } from "next";
import { BRAND } from "@/lib/brand";

// The marketing pages run on the taste-skill kit (public/assets): its CSS and scripts, not Tailwind.
export const metadata: Metadata = {
  title: `${BRAND.name}: B2B service firms ranked by checked reviews`,
  description:
    "Compare development, marketing, design and IT firms. A person reads every review before it counts, and the ranking formula is public.",
  openGraph: {
    type: "website",
    title: `${BRAND.name}: B2B service firms ranked by checked reviews`,
    description: "A directory of B2B service firms where every review is read by a person and the ranking formula is published.",
    images: ["/share.jpg"],
  },
  twitter: { card: "summary_large_image" },
  icons: { icon: "/favicon.svg" },
  other: { "site-kind": "software", "page-type": "software" },
};

export const viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#f1f4f9" };

const KIT_CSS = [
  "system.css", "ui/cards.css", "motion/motion.css", "backgrounds/backgrounds.css", "layout/layout.css", "icons/icon.css",
  "ui/base.css", "ui/window/fragment.css", "ui/search/fragment.css", "ui/checklist/fragment.css",
  "ui/notify/fragment.css", "ui/toggles/fragment.css", "moments/line-carries-colour/moment.css",
];

const TOKENS = `:root {
  --p-bg: #f1f4f9; --p-surface: #ffffff; --p-ink: #111827; --p-muted: #4b5563;
  --p-accent: #1d5fd1; --p-accent-ink: #ffffff; --p-action: #1d5fd1; --p-action-ink: #ffffff;
  --p-inv-bg: #0f1623; --p-inv-surface: #1a2333; --p-inv-ink: #f1f4f9; --p-inv-muted: #9aa4b5;
  --p-inv-accent: #7fb0ff; --p-inv-accent-ink: #0f1623; --p-inv-action: #f1f4f9; --p-inv-action-ink: #0f1623;
  --font-display: "Manrope", system-ui, sans-serif;
  --font-text: "Manrope", system-ui, sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace;
  --display-weight: 500; --display-tracking: -0.035em; --display-tracking-xl: -0.045em; --ly-scale: 0.97;
}`;

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-type="software" data-radius="soft" data-ground="sky" data-buttons="solid" data-motion="">
      <head>
        <meta name="site-kind" content="software" />
        <meta name="page-type" content="software" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Manrope:wght@400..700&family=JetBrains+Mono:wght@400..500&display=swap"
        />
        {KIT_CSS.map((f) => <link key={f} rel="stylesheet" href={`/assets/${f}`} />)}
        <style dangerouslySetInnerHTML={{ __html: TOKENS }} />
        <script
          dangerouslySetInnerHTML={{
            __html:
              "document.documentElement.classList.add('m-enter');setTimeout(()=>document.documentElement.classList.add('m-enter-done'),700);" +
              "document.documentElement.classList.add('mo-js');setTimeout(()=>document.documentElement.classList.add('mo-safe'),2500)",
          }}
        />
        <script src="/assets/backgrounds/backgrounds.js" />
        <link rel="modulepreload" href="/assets/moments/moments.js" />
        <link rel="modulepreload" href="/assets/moments/lib.js" />
        <link rel="modulepreload" href="/assets/moments/line-carries-colour/moment.js" />
      </head>
      <body className="bg-topglow">
        {children}
        <script type="module" src="/assets/system.js" />
        <script type="module" src="/assets/motion/motion.js" />
        <script type="module" src="/assets/layout/layout.js" />
      </body>
    </html>
  );
}
