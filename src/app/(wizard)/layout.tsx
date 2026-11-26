import type { Metadata } from "next";
import { Schibsted_Grotesk } from "next/font/google";
import { BRAND } from "@/lib/brand";
import "../(app)/globals.css";

const schibsted = Schibsted_Grotesk({ variable: "--font-schibsted", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: `List your firm · ${BRAND.name}`, template: `%s · ${BRAND.name}` },
  description: "List your firm on Vettd in five steps. Listing is free.",
};

// A focused shell for the listing wizard: no site navigation, just the mark and a way out.
export default function WizardLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${schibsted.variable} antialiased`}>{children}</body>
    </html>
  );
}
