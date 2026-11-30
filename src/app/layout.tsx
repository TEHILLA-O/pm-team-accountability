import type { Metadata } from "next";
import { Figtree, Fraunces } from "next/font/google";
import { Shell } from "@/components/shell";
import "./globals.css";

const sans = Figtree({ subsets: ["latin"], variable: "--font-sans" });
const display = Fraunces({ subsets: ["latin"], variable: "--font-display" });

export const metadata: Metadata = {
  title: "Team Accountability and Follow up",
  description: "Track promises, notice dates that passed, draft kind reminders, and escalate unresolved blockers.",
};

export const dynamic = "force-dynamic";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${sans.variable} ${display.variable} font-sans antialiased`}>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
