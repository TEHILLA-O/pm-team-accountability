import type { Metadata } from "next";
import { Figtree, Fraunces } from "next/font/google";
import { Shell } from "@/components/shell";
import { currentAccess } from "@/lib/session";
import { siteUrl } from "@/lib/site";
import "./globals.css";

const sans = Figtree({ subsets: ["latin"], variable: "--font-sans" });
const display = Fraunces({ subsets: ["latin"], variable: "--font-display" });

const description = "Track promises, notice dates that passed, draft kind reminders, and escalate unresolved blockers.";

export const metadata: Metadata = {
  metadataBase: siteUrl(),
  title: {
    default: "Team Accountability and Follow up",
    template: "%s · Team Accountability",
  },
  description,
  applicationName: "Team Accountability and Follow up",
  robots: { index: true, follow: true },
  openGraph: {
    title: "Team Accountability and Follow up",
    description,
    type: "website",
    siteName: "Northline Studio",
  },
  twitter: {
    card: "summary_large_image",
    title: "Team Accountability and Follow up",
    description,
  },
};

export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const access = await currentAccess();
  return (
    <html lang="en">
      <body className={`${sans.variable} ${display.variable} font-sans antialiased`}>
        <Shell access={access}>{children}</Shell>
      </body>
    </html>
  );
}
