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

export const viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#17313b" };

const KIT_CSS = [
  "system.css", "ui/cards.css", "motion/motion.css", "backgrounds/backgrounds.css", "layout/layout.css", "icons/icon.css",
  "ui/base.css", "ui/window/fragment.css", "ui/search/fragment.css", "ui/checklist/fragment.css",
  "ui/notify/fragment.css", "ui/toggles/fragment.css", "moments/line-carries-colour/moment.css",
];

const TOKENS = `:root {
  --p-bg: #f3f5f5; --p-surface: #ffffff; --p-ink: #17313b; --p-muted: #56676d;
  --p-accent: #1b6a89; --p-accent-ink: #ffffff; --p-action: #e03a26; --p-action-ink: #ffffff;
  --p-inv-bg: #17313b; --p-inv-surface: #1f3f4b; --p-inv-ink: #ffffff; --p-inv-muted: #b5c5ca;
  --p-inv-accent: #5ccb95; --p-inv-accent-ink: #17313b; --p-inv-action: #e03a26; --p-inv-action-ink: #ffffff;
  --font-display: "Schibsted Grotesk", system-ui, sans-serif;
  --font-text: "Schibsted Grotesk", system-ui, sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace;
  --display-weight: 400; --display-tracking: -0.035em; --display-tracking-xl: -0.042em; --ly-scale: 0.98;
}`;

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-type="software" data-radius="soft" data-ground="sage" data-buttons="tonal" data-motion="">
      <head>
        <meta name="site-kind" content="software" />
        <meta name="page-type" content="software" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Schibsted+Grotesk:wght@400..700&family=JetBrains+Mono:wght@400..500&display=swap"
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
      <body>
        {children}
        <script type="module" src="/assets/system.js" />
        <script type="module" src="/assets/motion/motion.js" />
        <script type="module" src="/assets/layout/layout.js" />
      </body>
    </html>
  );
}
