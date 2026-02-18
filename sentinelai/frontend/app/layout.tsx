import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "SentinelAI - Agentic Threat Detection",
  description: "Runtime security monitor for autonomous AI agents.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body>{children}</body>
    </html>
  );
}
